import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const t = await start({ csv: 'name,n\nHelicobacter pylori (a),1\nHelicobacter pylori (b),2\nE coli,3\nSalmonella,4\n' });
try {
  await t.ev("setCellSel(1,0,1,0); S.active={r:1,c:0}; document.activeElement.blur()");
  await t.ev("openFilter({stopPropagation(){},preventDefault(){},currentTarget:document.body,target:document.body},0)"); await t.wait(300);
  check('focus not in search yet', await t.ev("document.activeElement===popup.querySelector('.fsrch')"), false);
  await t.key('p'); await t.type('p'); // keydown focuses the box; the char lands in it
  await t.type('ylori');
  check('typed text in search', await t.ev("popup.querySelector('.fsrch').value"), 'pylori');
  check('grid did not start editing', await t.ev('!!editing'), false);
  check('matches selected', await t.ev('vis.length'), 2);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
