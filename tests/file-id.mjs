// A file's remembered view follows it when it is renamed / moved (same NTFS file ID), and falls back to the
// path otherwise.   node tests/file-id.mjs
import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const A = 'C:\\data\\a.csv', B = 'C:\\moved\\renamed.csv', C = 'C:\\data\\other.csv';
const csv = 'k,v,d\nx,3,a\ny,1,b\nx,2,c\ny,4,d\n';
const t = await start({ csv, filePath: A, fileIds: { [A]: 'V1-F1', [B]: 'V1-F1', [C]: 'V1-F9' } });
const view = () => t.ev("JSON.stringify({vis:vis.slice(), f:S.filters[0]?[...S.filters[0]]:null, order:S.sortOrder})");
const keys = () => Object.keys(t.vs.data);
const reopenAs = async (path, id) => { t.cfg.filePath = path; t.cfg.fileIds[path] = id; await t.reload(); await t.wait(500); };
try {
  await t.wait(300);
  check('file ID picked up for the open file', await t.ev('S.fileId'), 'V1-F1');
  await t.ev("S.filters[0]=new Set(['x']); S.sortOrder=[{c:1,dir:'desc'}]; refreshRows(); syncFilterBtns()");
  await t.wait(700);
  check('stored under the path, with the ID', [keys(), t.vs.data['c:\\data\\a.csv']?.id], [['c:\\data\\a.csv'], 'V1-F1']);

  // renamed / moved: new path, same ID
  await reopenAs(B, 'V1-F1');
  check('view follows the file to its new path', await view(), '{"vis":[1,3],"f":["x"],"order":[{"c":1,"dir":"desc"}]}');
  await t.wait(700);
  check('entry re-keyed to the new path (old one gone)', keys(), ['c:\\moved\\renamed.csv']);

  // a different file (different ID) at a new path gets nothing
  await reopenAs(C, 'V1-F9');
  check('unrelated file with another ID: nothing applied', await view(), '{"vis":[1,2,3,4],"f":null,"order":[]}');
  check('...and the stored view is untouched', keys(), ['c:\\moved\\renamed.csv']);

  // a copy with no ID: matched by path only, so nothing at a new path
  await reopenAs('C:\\elsewhere\\copy.csv', null);
  check('no ID, new path: nothing applied', await view(), '{"vis":[1,2,3,4],"f":null,"order":[]}');

  // same path, but the file was replaced (new ID): path still wins and the ID is refreshed
  await reopenAs(B, 'V1-F77');
  check('same path, new ID: view applied by path', await view(), '{"vis":[1,3],"f":["x"],"order":[{"c":1,"dir":"desc"}]}');
  await t.wait(700);
  check('ID refreshed in the cache', t.vs.data['c:\\moved\\renamed.csv']?.id, 'V1-F77');

  // same ID but the header row differs: not applied
  t.vs.data['c:\\moved\\renamed.csv'].headers = ['k', 'v', 'CHANGED'];
  await reopenAs('C:\\third\\x.csv', 'V1-F77');
  check('same ID, different columns: not applied', await view(), '{"vis":[1,2,3,4],"f":null,"order":[]}');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
