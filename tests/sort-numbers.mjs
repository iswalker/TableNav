// Numbers with thousands separators / $ / % sort as numbers, in every sort path.   node tests/sort-numbers.mjs
import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'n,tag\n"1,000",a\n2,b\n10,c\n"12,345.5",d\n1,e\n,f\n' });
const col0 = () => t.ev('JSON.stringify(vis.map(r=>S.rows[r][0]))');
try {
  await t.ev("S.sort={c:0,dir:'asc'}; refreshRows()");
  check('header sort asc: 1,000 sits between 10 and 12,345.5; blank last', await col0(), '["1","2","10","1,000","12,345.5",""]');
  await t.ev("S.sort={c:0,dir:'desc'}; refreshRows()");
  check('desc', await col0(), '["12,345.5","1,000","10","2","1",""]');
  await t.ev("S.sort=null; S.sortOrder=[{c:0,dir:'asc'}]; refreshRows()");
  check('default sort order uses it too', await col0(), '["1","2","10","1,000","12,345.5",""]');
  await t.ev("S.sortOrder=[]; sortColumn(0,'asc')");
  check('physical Sort A-Z column sort', await t.ev('JSON.stringify(S.rows.slice(1).map(r=>r[0]))'), '["1","2","10","1,000","12,345.5",""]');
  check('sortNum: separators ok, stray commas are text', await t.ev("JSON.stringify(['1,000','$1,000.50','-1,000','50%','1,2,3','12,34','abc','',' 7 '].map(sortNum))"), '[1000,1000.5,-1000,50,null,null,null,null,7]');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
