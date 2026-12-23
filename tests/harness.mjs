// Headless test harness for TableNav.html — no exe, no window.
//
// Serves ../TableNav.html from a tiny Node server that stands in for the exe's /api/* endpoints
// (only the ones the page needs), and drives it in a HEADLESS Edge/Chrome over the DevTools
// protocol. Headless means no window is ever created, so it can't interrupt the owner.
// Use this for everything in the HTML/JS layer; test the full exe only for TableNav.cs changes.
//
//   import { start } from './harness.mjs';
//   const t = await start({ csv: 'a,b\n1,2\n' });   // csv: initial file (optional)
//   await t.ev('S.rows.length');                      // evaluate JS in the page (awaited, by value)
//   await t.key('ArrowDown', { shift: true });        // real key events (keyDown+keyUp)
//   await t.paste('x\ty');                            // synthetic paste with its own DataTransfer
//   await t.stop();
//
// Never touches the real clipboard. Do NOT location.reload() — fine here (shutdown is stubbed),
// but it isn't how the real app behaves.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const HTML = path.join(here, '..', 'TableNav.html');
const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
];
const VK = { Enter: 13, Tab: 9, Escape: 27, Delete: 46, Backspace: 8, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function start({ csv = null, filePath = 'C:\\test\\sample.csv', files = {}, viewstate = {}, fileIds = {} } = {}) {
  const cfg = { csv, filePath, fileIds };      // mutable from tests (t.cfg): lets a test "move" the file between reloads
  const saved = {};                       // path -> last body POSTed to /api/save
  const vs = { data: viewstate };         // /api/viewstate store (the exe keeps this in %LOCALAPPDATA%)
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    const body = await new Promise(r => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => r(Buffer.concat(c).toString('utf8'))); });
    const send = (code, type, data, hdr = {}) => { res.writeHead(code, { 'Content-Type': type, 'Access-Control-Expose-Headers': 'X-File-Path', ...hdr }); res.end(data); };
    if (u.pathname === '/' || u.pathname === '/TableNav.html') return send(200, 'text/html; charset=utf-8', fs.readFileSync(HTML));
    if (u.pathname === '/api/load') {
      const p = u.searchParams.get('path');
      const text = p ? (files[p] ?? (p === cfg.filePath ? cfg.csv : null)) : cfg.csv;
      if (text == null) return send(204, 'text/plain', '');
      return send(200, 'text/plain; charset=utf-8', text, { 'X-File-Path': p || cfg.filePath });
    }
    if (u.pathname === '/api/save') { saved[u.searchParams.get('path')] = body; return send(200, 'application/json', '{"ok":true}'); }
    if (u.pathname === '/api/viewstate') { if (req.method === 'POST') { vs.data = JSON.parse(body || '{}'); return send(200, 'application/json', '{"ok":true}'); } return send(200, 'application/json', JSON.stringify(vs.data)); }
    if (u.pathname === '/api/fileid') return send(200, 'application/json', JSON.stringify({ id: cfg.fileIds[u.searchParams.get('path')] ?? null }));
    if (u.pathname === '/api/session') return send(200, 'application/json', '[]');
    if (u.pathname === '/api/heartbeat' || u.pathname === '/api/shutdown') return send(200, 'text/plain', 'ok');
    send(404, 'text/plain', 'not stubbed');   // /api/pick, /api/saveas, ... : the page falls back as with an old exe
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const appPort = server.address().port;

  const exe = BROWSERS.find(p => fs.existsSync(p));
  if (!exe) throw new Error('No Edge/Chrome found');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tn-test-'));
  const cdpPort = 9400 + Math.floor(Math.random() * 500);
  const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`, '--window-size=1400,900',
    `http://127.0.0.1:${appPort}/`], { stdio: 'ignore' });

  let page;
  for (let i = 0; i < 100 && !page; i++) {
    await wait(100);
    try { page = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find(t => t.type === 'page' && t.url.startsWith(`http://127.0.0.1:${appPort}`)); } catch {}
  }
  if (!page) { proc.kill(); server.close(); throw new Error('headless browser did not start'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (pend[d.id]) pend[d.id](d); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });

  const ev = async expr => {
    const r = (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result;
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const t = {
    appPort, saved, vs, cfg, ev, wait, send,
    // Simulate an app restart: reload the page (the stub server stays up, like the relaunched exe).
    async reload() { await send('Page.reload', {}); await wait(300); await t.ready(); },
    // Wait until the page has finished its startup load.
    async ready() { for (let i = 0; i < 100; i++) { if (await ev('typeof S!=="undefined" && S.rows && S.rows.length>0')) return; await wait(100); } throw new Error('page not ready'); },
    async key(k, { shift = false, ctrl = false, alt = false } = {}) {
      const modifiers = (alt ? 1 : 0) | (ctrl ? 2 : 0) | (shift ? 8 : 0);
      const code = k.length === 1 ? (/[a-z]/i.test(k) ? 'Key' + k.toUpperCase() : 'Digit' + k) : k;
      const vk = VK[k] ?? k.toUpperCase().charCodeAt(0);
      for (const type of ['rawKeyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, modifiers, windowsVirtualKeyCode: vk });
      await wait(100);
    },
    async type(text) { for (const ch of text) { await send('Input.dispatchKeyEvent', { type: 'char', text: ch, key: ch }); } await wait(60); },
    // Synthetic paste event with its own DataTransfer (target: the document, like a real grid paste).
    paste: text => ev(`(function(){const dt=new DataTransfer();dt.setData('text/plain',${JSON.stringify(text)});` +
      `if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();` +
      `document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));})()`),
    async stop() { try { ws.close(); } catch {} proc.kill(); server.close(); await wait(300); try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} },
  };
  await t.ready();
  return t;
}
