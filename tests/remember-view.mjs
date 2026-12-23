import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'k,v,d\nx,3,a\ny,1,b\nx,2,c\ny,4,d\n', filePath: 'C:\\data\\sample.csv' });
const view = () => t.ev("JSON.stringify({vis:vis.slice(), f:Object.keys(S.filters), fv:S.filters[0]?[...S.filters[0]]:null, s:S.searchFilters, sort:S.sort, clr:!document.getElementById('bcf').disabled})");
try {
  await t.ev("S.filters[0]=new Set(['x']); S.sort={c:1,dir:'desc'}; refreshRows(); syncFilterBtns()");
  await t.wait(700);                                         // debounce -> POST /api/viewstate
  check('view saved in the app cache', Object.keys(t.vs.data), ['c:\\data\\sample.csv']);
  await t.reload();                                           // "Ctrl-R"
  check('filters + sort restored after restart', await view(), '{"vis":[1,3],"f":["0"],"fv":["x"],"s":{},"sort":{"c":1,"dir":"desc"},"clr":true}');
  // clearing removes the memory
  await t.ev('clearAllFilters(); S.sort=null; refreshRows()'); await t.wait(700);
  check('cleared view is forgotten', Object.keys(t.vs.data), []);
  await t.reload();
  check('nothing applied when nothing remembered', await t.ev("JSON.stringify([vis.length, Object.keys(S.filters).length, S.sort])"), '[4,0,null]');
  // search filter + date/num remembered; headers changed -> ignored
  await t.ev("S.searchFilters[2]='b'; refreshRows()"); await t.wait(700);
  t.vs.data[Object.keys(t.vs.data)[0]].headers = ['k','v','CHANGED'];
  await t.reload();
  check('ignored when the header row differs', await t.ev("JSON.stringify([vis.length, S.searchFilters])"), '[4,{}]');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
