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
  check('2x1 into 3x1 repeats until the selection is full (partial last repeat)', JSON.parse(await grid()).slice(0,4), ['X....','Y....','X....','.....']);
  await reset(); await sel(1,0,1,4); await t.paste('X\tY\tZ');
  check('1x3 into 1x5: XYZXY', JSON.parse(await grid()).slice(0,2), ['XYZXY','.....']);
  await reset(); await sel(1,0,1,5-1); await t.paste('X\nY');
  check('2x1 into 1x5 selection -> 2 rows, tiles across', JSON.parse(await grid()).slice(0,3), ['XXXXX','YYYYY','.....']);
  await reset(); await sel(2,1,2,1); await t.paste('X\tY');
  check('single cell target unchanged', JSON.parse(await grid()).slice(0,3), ['.....','.XY..','.....']);
  // ---- paste a grid into the column headers ----
  await reset();
  await t.ev('setColSel(1,1)'); await t.paste('H1\tH2\tH3\nr1a\tr1b\tr1c\nr2a\tr2b\tr2c');
  check('column selected: first clipboard row becomes headers', await t.ev('JSON.stringify(S.rows.slice(0,4).map(r=>r.join("|")))'), '["a|H1|H2|H3|e","....."]'.replace('"....."]','"."]') && JSON.stringify(['a|H1|H2|H3|e','.|r1a|r1b|r1c|.','.|r2a|r2b|r2c|.','.|.|.|.|.']));
  await t.key('z', { ctrl: true });
  check('undo restores headers', await t.ev('JSON.stringify(S.rows[0])'), '["a","b","c","d","e"]');
  // header editor open + multi-cell clipboard
  await t.ev("editHeader({stopPropagation(){}, currentTarget: document.querySelector('#gh th[data-c=\"2\"] .hn')}, 2)"); await t.wait(100);
  await t.ev(`(function(){const ta=document.querySelector('#gh textarea'); const dt=new DataTransfer(); dt.setData('text/plain','P\\tQ\\nv1\\tv2'); ta.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));})()`); await t.wait(150);
  check('paste grid from header editor', await t.ev('JSON.stringify([S.rows[0], S.rows[1].slice(0,5)])'), JSON.stringify([['a','b','P','Q','e'],['.','.','v1','v2','.']]));
  // single-line text into the header editor is left to the browser (not intercepted)
  await t.ev("editHeader({stopPropagation(){}, currentTarget: document.querySelector('#gh th[data-c=\"0\"] .hn')}, 0)"); await t.wait(100);
  check('single-line paste in header editor not intercepted', await t.ev(`(function(){const ta=document.querySelector('#gh textarea'); const dt=new DataTransfer(); dt.setData('text/plain','Name'); const ev=new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}); ta.dispatchEvent(ev); return ev.defaultPrevented;})()`), false);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
