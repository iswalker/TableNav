import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'a,b\n1,2\n3,4\n', filePath: 'C:\\data\\x.csv' });
const st = () => t.ev("JSON.stringify({dirty:S.dirty, save:!document.getElementById('bsv').disabled, title:document.title.startsWith('●')})");
const edit = async (r, c, v) => { await t.ev(`editCell(${r},${c})`); await t.wait(60); await t.ev(`document.querySelector('input.ce').value=${JSON.stringify(v)}; commitEdit()`); await t.wait(50); };
const CLEAN = '{"dirty":false,"save":false,"title":false}', DIRTY = '{"dirty":true,"save":true,"title":true}';
try {
  check('freshly loaded is clean', await st(), CLEAN);
  await edit(1, 0, '9');
  check('edit -> dirty', await st(), DIRTY);
  await edit(1, 0, '1');                      // type the original value back
  await t.wait(600);
  check('changed back to original -> clean again', await st(), CLEAN);
  // delete a cell then undo
  await t.ev("setCellSel(2,1,2,1); S.active={r:2,c:1}"); await t.key('Delete');
  check('delete -> dirty', await st(), DIRTY);
  await t.key('z', { ctrl: true }); await t.wait(600);
  check('undo back to saved -> clean', await st(), CLEAN);
  // real change stays dirty
  await edit(2, 1, 'new'); await t.wait(600);
  check('genuine change stays dirty', await st(), DIRTY);
  // save -> clean, and the new saved content is the baseline
  await t.ev('saveFile(false)'); await t.wait(300);
  check('after save -> clean', await st(), CLEAN);
  await edit(2, 1, 'newer'); await t.wait(100);
  check('edit after save -> dirty', await st(), DIRTY);
  await edit(2, 1, 'new'); await t.wait(600);
  check('back to the saved value -> clean', await st(), CLEAN);
  // whitespace-only differences still count as a change
  await edit(1, 0, '1 '); await t.wait(600);
  check('trailing space is a real change', await st(), DIRTY);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
