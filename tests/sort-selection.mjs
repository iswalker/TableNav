import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'a,b,c\n4,9,x\n2,1,y\n7,5,z\n,3,w\n8,2,v\n' });
const col = c => t.ev(`JSON.stringify(S.rows.slice(1).map(r=>r[${c}]))`);
const sel = (r1,c1,r2,c2) => t.ev(`setCellSel(${r1},${c1},${r2},${c2}); S.active={r:${r1},c:${c1}}`);
try {
  await sel(1,0,3,0); await t.ev("sortSelection('asc')");
  check('column asc: 4,2,7 -> 2,4,7 (rest untouched)', await col(0), '["2","4","7","","8"]');
  await t.ev("sortSelection('desc')");
  check('desc', await col(0), '["7","4","2","","8"]');
  await sel(1,0,5,0); await t.ev("sortSelection('asc')");
  check('blanks last', await col(0), '["2","4","7","8",""]');
  // multi-column: one combined set, filled down col 1 then col 2
  await sel(1,0,3,1); await t.ev("sortSelection('asc')");   // set: 2,4,7 + 9,1,5 -> 1,2,4,5,7,9
  check('multi-col col1', await col(0), '["1","2","4","8",""]');
  check('multi-col col2', await col(1), '["5","7","9","3","2"]');
  // filtered: hidden rows untouched
  await t.ev("S.filters[2]=new Set(['x','z','v']); refreshRows()");
  await sel(1,0,5,0); await t.ev("sortSelection('desc')");
  check('filtered: only visible cells sorted, hidden untouched', await col(0), '["4","2","1","8",""]');
  check('can sort multi-cell only', [await t.ev('canSortSelection()'), await sel(2,0,2,0).then(()=>t.ev('canSortSelection()'))], [true,false]);
  await t.ev("S.filters={}; refreshRows()"); await sel(1,0,3,0);
  await t.key('z', { ctrl: true });
  check('undo', await col(0), '["1","2","4","8",""]');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
