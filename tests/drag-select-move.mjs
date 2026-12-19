import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const rows = ['a,b,c,d,e']; for (let i = 1; i <= 12; i++) rows.push([1,2,3,4,5].map(c => `r${i}c${c}`).join(','));
const t = await start({ csv: rows.join('\n') + '\n' });
const mouse = (type, x, y, buttons = 1) => t.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1 });
const pt = sel => t.ev(`(function(){const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,bottom:r.bottom,top:r.top};})()`);
const drag = async (from, to, steps = 6, dy = 0, dx = 0) => {
  const a = await pt(from), b = await pt(to);
  await mouse('mouseMoved', a.x, a.y, 0); await mouse('mousePressed', a.x, a.y);
  for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', a.x + (b.x - a.x) * i / steps + (i === steps ? dx : 0), a.y + (b.y - a.y) * i / steps + (i === steps ? dy : 0)); await t.wait(40); }
  await mouse('mouseReleased', b.x + dx, b.y + dy, 0); await t.wait(150);
};
const rs = () => t.ev('JSON.stringify([...S.rowSel].sort((a,b)=>a-b))');
const cs = () => t.ev('JSON.stringify(colSel&&[colSel.c1,colSel.c2])');
const colOrder = () => t.ev('JSON.stringify(S.rows[0])');
const firstCol = () => t.ev('JSON.stringify(S.rows.slice(1).map(r=>r[0]))');
try {
  // ---- rows: drag on unselected rows selects ----
  await drag('td.rn[data-r="3"]', 'td.rn[data-r="6"]');
  check('row drag selects 3..6 (no move)', [await rs(), await firstCol()], ['[3,4,5,6]', JSON.stringify(Array.from({length:12},(_, i)=>`r${i+1}c1`))]);
  check('counter after row drag-select', await t.ev("document.getElementById('sr').textContent+' / '+document.getElementById('sc').textContent"), '4 rows / 5 cols');
  // click on a selected row (no drag) narrows selection
  const a = await pt('td.rn[data-r="4"]'); await mouse('mousePressed', a.x, a.y); await mouse('mouseReleased', a.x, a.y, 0); await t.wait(100);
  check('click selected row narrows to it', await rs(), '[4]');
  // ---- rows: drag on selected rows moves ----
  await drag('td.rn[data-r="3"]', 'td.rn[data-r="6"]');            // select 3..6
  await drag('td.rn[data-r="4"]', 'td.rn[data-r="9"]', 6, -11);   // drop on the gap just above row 9
  const after = JSON.parse(await firstCol()).join(',');
  check('selected rows 3..6 moved together before row 9', after, 'r1c1,r2c1,r7c1,r8c1,r3c1,r4c1,r5c1,r6c1,r9c1,r10c1,r11c1,r12c1');
  check('moved rows stay selected', await rs(), '[5,6,7,8]');
  check('counter shows moved selection', await t.ev("document.getElementById('sr').textContent+' / '+document.getElementById('sc').textContent"), '4 rows / 5 cols');
  await t.key('z', { ctrl: true });
  check('undo restores order', JSON.parse(await firstCol()).join(','), Array.from({length:12},(_, i)=>`r${i+1}c1`).join(','));
  // ---- columns ----
  await t.ev('clearCellSel(); S.rowSel.clear(); document.querySelectorAll("tr.rs").forEach(t=>t.classList.remove("rs"))');
  await drag('#gh th[data-c="0"]', '#gh th[data-c="1"]', 4);
  check('column drag selects 0..1 (no move)', [await cs(), await colOrder()], ['[0,1]', '["a","b","c","d","e"]']);
  check('counter after column drag-select', await t.ev("document.getElementById('sr').textContent+' / '+document.getElementById('sc').textContent"), '12 rows / 2 cols');
  await drag('#gh th[data-c="0"]', '#gh th[data-c="4"]', 6, 0, 200);   // drop at the right end
  check('selected columns moved together to the end', [await colOrder(), await cs()], ['["c","d","e","a","b"]', '[3,4]']);
  // click on a selected column narrows
  const h = await pt('#gh th[data-c="4"] .hn'); await mouse('mousePressed', h.x, h.y); await mouse('mouseReleased', h.x, h.y, 0); await t.wait(100);
  check('click selected column narrows', await cs(), '[4,4]');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
