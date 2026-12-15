import fs from 'node:fs';
import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const rows = ['a,b,c,d,e']; for (let i = 1; i <= 30; i++) rows.push([1,2,3,4,5].map(c => `v${i}${c}`).join(','));
const t = await start({ csv: rows.join('\n') + '\n' });
const hl = () => t.ev(`JSON.stringify({rows:[...document.querySelectorAll('#tb td.rn.rh')].map(td=>+td.dataset.r), cols:[...document.querySelectorAll('#gh th[data-c]')].filter(th=>getComputedStyle(th).backgroundColor==='rgb(200, 216, 244)').map(th=>+th.dataset.c)})`);
try {
  await t.ev('setCellSel(3,1,5,2); S.active={r:3,c:1}; updateSelDOM()');
  check('range highlights rows 3-5, cols 1-2', await hl(), '{"rows":[3,4,5],"cols":[1,2]}');
  await t.ev('setCellSel(8,4,8,4)');
  check('single cell', await hl(), '{"rows":[8],"cols":[4]}');
  await t.key('ArrowDown');
  check('arrow moves highlight', await hl(), '{"rows":[9],"cols":[4]}');
  await t.ev('clearCellSel(); S.active=null; updateSelDOM()');
  check('cleared', await hl(), '{"rows":[],"cols":[]}');
  await t.ev('setCellSel(2,0,4,1)');
  const shot = await t.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 700, height: 260, scale: 1 } });
  if (process.env.SHOT) fs.writeFileSync(process.env.SHOT, Buffer.from(shot.result.data, 'base64'));
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
