import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'k,v\na,3\nb,\nc,1\nd,\ne,2\n' });
const col = () => t.ev('JSON.stringify(S.rows.slice(1).map(r=>r[1]))');
const shown = () => t.ev('JSON.stringify(vis.map(r=>S.rows[r][1]))');
try {
  await t.ev("sortColumn(1,'asc')");  check('menu asc: blanks last', await col(), '["1","2","3","",""]');
  await t.ev("sortColumn(1,'desc')"); check('menu desc: blanks last', await col(), '["3","2","1","",""]');
  await t.ev("S.sort={c:1,dir:'asc'}; refreshRows()");  check('header asc: blanks last', await shown(), '["1","2","3","",""]');
  await t.ev("S.sort={c:1,dir:'desc'}; refreshRows()"); check('header desc: blanks last', await shown(), '["3","2","1","",""]');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
