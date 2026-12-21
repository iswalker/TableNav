import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'cur,mixed,pct,txt\n$10.50,$5,10%,abc\n"$1,200.00",7,20%,def\n,hello,,\n,x,,\n' });
const enter = async (r, c, v) => { await t.ev(`editCell(${r},${c})`); await t.wait(80); await t.ev(`document.querySelector('input.ce').value=${JSON.stringify(v)}; commitEdit()`); await t.wait(50); return t.ev(`S.rows[${r}][${c}]`); };
try {
  check('currency column: 43 -> $43.00', await enter(3, 0, '43'), '$43.00');
  check('negative', await enter(4, 0, '-7.5'), '-$7.50');
  check('thousands entry', await enter(4, 0, '1,234'), '$1234.00');
  check('already currency left alone', await enter(3, 0, '$9'), '$9');
  check('text left alone', await enter(3, 0, 'n/a'), 'n/a');
  check('blank left alone', await enter(3, 0, ''), '');
  check('mixed column: as typed', await enter(4, 1, '43'), '43');
  check('percent column: 43 -> 43%', await enter(3, 2, '43'), '43%');
  check('text column: as typed', await enter(3, 3, '43'), '43');
  check('displays as currency', await t.ev("fmtCell(S.rows[4][0])"), '$1,234.00');
  await t.ev('editCell(3,0)'); await t.wait(80);
  await t.ev("document.querySelector('input.ce').value='5'; commitEdit()");
  await t.key('z', { ctrl: true });
  check('undo restores', await t.ev('S.rows[3][0]'), '');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
