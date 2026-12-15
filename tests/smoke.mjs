// Example / regression checks for the HTML layer. Run: node tests/smoke.mjs
import { start } from './harness.mjs';
let fails = 0;
const check = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };

const t = await start({ csv: 'a,b\nx,1\ny,2\nx,3\ny,4\nx,5\n' });
try {
  // Up/Down while editing commits and moves; Left/Right stay in the text.
  await t.ev('editCell(2,1)'); await t.wait(100);
  await t.ev("document.querySelector('input.ce').value='EDIT'");
  await t.key('ArrowDown');
  check('down commits + moves', await t.ev('JSON.stringify([S.rows[2][1], S.active.r, !!editing])'), '["EDIT",3,false]');

  // Paste into a filtered selection only touches visible rows.
  await t.ev("S.filters[0]=new Set(['x']); refreshRows(); setCellSel(1,1,5,1); S.active={r:1,c:1}");
  await t.paste('Z');
  check('paste skips hidden rows', await t.ev('JSON.stringify(S.rows.map(r=>r[1]))'), '["b","Z","EDIT","Z","4","Z"]');

  // Ctrl-Z undoes the paste, keeps the filter.
  await t.key('z', { ctrl: true });
  check('undo keeps filter', await t.ev('JSON.stringify([S.rows.map(r=>r[1]), Object.keys(S.filters)])'), '[["b","1","EDIT","3","4","5"],["0"]]');

  // Save goes through /api/save.
  await t.ev('S.dirty=true'); await t.ev('saveFile()'); await t.wait(200);
  check('save posts csv', Object.keys(t.saved).length, 1);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
