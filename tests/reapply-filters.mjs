import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'k,v\nx,1\ny,2\nx,3\ny,4\nx,5\n' });
const st = () => t.ev("JSON.stringify({vis:vis.slice(), dis:document.getElementById('brf').disabled, pri:document.getElementById('brf').classList.contains('pri')})");
const edit = async (r, c, v) => { await t.ev(`editCell(${r},${c})`); await t.wait(60); await t.ev(`document.querySelector('input.ce').value=${JSON.stringify(v)}; commitEdit()`); await t.wait(50); };
try {
  check('initial: disabled', await st(), '{"vis":[1,2,3,4,5],"dis":true,"pri":false}');
  await t.ev("S.filters[0]=new Set(['x']); refreshRows()");
  check('filtered, nothing stale: disabled', await st(), '{"vis":[1,3,5],"dis":true,"pri":false}');
  await edit(1, 0, 'y');           // row 1 now violates the filter
  check('edited row stays; Reapply enabled', await st(), '{"vis":[1,3,5],"dis":false,"pri":true}');
  await edit(3, 0, 'z');           // a second one
  await t.ev("clearCellSel()");
  await t.ev('reapplyFilters()');
  check('Reapply hides them, disables button', await st(), '{"vis":[5],"dis":true,"pri":false}');
  // edit that still matches the filter: no stale
  await t.ev("S.filters={}; S.filters[0]=new Set(['x','y','z']); refreshRows()");
  await edit(5, 1, '9');
  check('edit that still passes: no pin', (await st()), '{"vis":[1,2,3,4,5],"dis":true,"pri":false}');
  // Delete key on a filtered view pins rows that stop matching a value filter on that column
  await t.ev("S.filters={}; S.filters[1]=new Set(['2','9']); refreshRows(); setCellSel(2,1,2,1); S.active={r:2,c:1}");
  await t.key('Delete');
  check('cleared cell stays visible', await st(), '{"vis":[2,5],"dis":false,"pri":true}');
  // changing filters drops pins
  await t.ev("S.filters={}; S.filters[1]=new Set(['9']); refreshRows()");
  check('filter change applies immediately', await st(), '{"vis":[5],"dis":true,"pri":false}');
  // Clear Filters disables
  await t.ev("S.filters={}; S.filters[1]=new Set(['9']); refreshRows()");
  await edit(5, 1, '8');
  check('stale again', (await st()), '{"vis":[5],"dis":false,"pri":true}');
  await t.ev('clearAllFilters()');
  check('Clear Filters -> disabled', await st(), '{"vis":[1,2,3,4,5],"dis":true,"pri":false}');
  // undo
  await t.ev("S.filters={}; S.filters[0]=new Set(['x']); refreshRows()");
  await edit(5, 0, 'q');
  await t.key('z', { ctrl: true });
  check('undo of pinned edit restores row, no stale', await st(), '{"vis":[5],"dis":true,"pri":false}');
  // paste
  await t.ev("setCellSel(5,0,5,0); S.active={r:5,c:0}"); await t.paste('q');
  check('paste that violates filter pins row', await st(), '{"vis":[5],"dis":false,"pri":true}');
  // Save triggers Reapply
  await t.ev("clearAllFilters(); S.rows[5][0]='x'; S.filters={}; S.filters[0]=new Set(['x']); refreshRows()");
  await edit(5, 0, 'w');
  check('pending before save', await st(), '{"vis":[5],"dis":false,"pri":true}');
  await t.ev('saveFile(false)'); await t.wait(300);
  check('Save applied the filters', await st(), '{"vis":[],"dis":true,"pri":false}');
  check('file saved with the edit', Object.values(t.saved)[0].includes('w,'), true);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
