import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const rows = ['a,b,c,d,e']; for (let i = 1; i <= 8; i++) rows.push('.,.,.,.,.');
const t = await start({ csv: rows.join('\n') + '\n' });
const grid = () => t.ev('JSON.stringify(S.rows.slice(1).map(r=>r.join("")))');
const sel = (r1,c1,r2,c2) => t.ev(`setCellSel(${r1},${c1},${r2},${c2}); S.active={r:${r1},c:${c1}}`);
const reset = () => t.ev("for(let r=1;r<S.rows.length;r++)S.rows[r]=['.','.','.','.','.']; buildGrid()");
try {
  await sel(1,0,4,0); await t.paste('X\tY\tZ');
  check('1x3 into 4x1 selection -> 4 rows x 3 cols', JSON.parse(await grid()).slice(0,5), ['XYZ..','XYZ..','XYZ..','XYZ..','.....']);
  await reset(); await sel(1,0,4,2); await t.paste('X\tY\tZ');
  check('1x3 into 4x3 selection', JSON.parse(await grid()).slice(0,5), ['XYZ..','XYZ..','XYZ..','XYZ..','.....']);
  await reset(); await sel(1,0,3,0); await t.paste('X\nY');
  check('2x1 into 3x1 (not a multiple) pastes once', JSON.parse(await grid()).slice(0,4), ['X....','Y....','.....','.....']);
  await reset(); await sel(1,0,1,5-1); await t.paste('X\nY');
  check('2x1 into 1x5 selection -> 2 rows, tiles across', JSON.parse(await grid()).slice(0,3), ['XXXXX','YYYYY','.....']);
  await reset(); await sel(2,1,2,1); await t.paste('X\tY');
  check('single cell target unchanged', JSON.parse(await grid()).slice(0,3), ['.....','.XY..','.....']);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
