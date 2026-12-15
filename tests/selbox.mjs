import fs from 'node:fs';
import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const rows = ['a,b,c,d,e']; for (let i = 1; i <= 300; i++) rows.push([1,2,3,4,5].map(c => `v${i}${c}`).join(','));
const t = await start({ csv: rows.join('\n') + '\n' });
// box rect vs. the real cells' rects (tolerance 1px)
const geom = () => t.ev(`(function(){const b=document.getElementById('sel-box').getBoundingClientRect(), c=document.getElementById('sel-clip');
  const s=S.cellSel; const a=document.querySelector('#tb td[data-r="'+s.r1+'"][data-c="'+s.c1+'"]'), z=document.querySelector('#tb td[data-r="'+s.r2+'"][data-c="'+s.c2+'"]');
  if(!a||!z) return JSON.stringify({clip:c.style.display});
  const ar=a.getBoundingClientRect(), zr=z.getBoundingClientRect();
  return JSON.stringify({clip:c.style.display, dl:Math.round(b.left-ar.left), dt:Math.round(b.top-ar.top), dr:Math.round(b.right-zr.right), db:Math.round(b.bottom-zr.bottom)});})()`);
try {
  await t.ev('setCellSel(3,1,6,3)');
  check('box matches range', await geom(), '{"clip":"block","dl":0,"dt":0,"dr":0,"db":0}');
  await t.ev("document.getElementById('gw').scrollTop = 24*100"); await t.wait(300);
  check('range scrolled off -> box not stray', JSON.parse(await t.ev("JSON.stringify({d:document.getElementById('sel-clip').style.display, top:document.getElementById('sel-box').getBoundingClientRect().bottom <= document.getElementById('sel-clip').getBoundingClientRect().top})")).top, true);
  await t.ev('setCellSel(120,0,125,4)'); await t.ev("document.getElementById('gw').scrollTop = 24*115"); await t.wait(300);
  check('box matches after scroll', await geom(), '{"clip":"block","dl":0,"dt":0,"dr":0,"db":0}');
  await t.ev('setCellSel(130,2,130,2)');
  check('single cell: no box', await t.ev("document.getElementById('sel-clip').style.display"), 'none');
  await t.ev("S.filters[0]=new Set(['v101','v103','v105']); refreshRows(); setCellSel(1,0,300,1)"); // sanity: filtered range doesn't throw
  await t.ev("clearCellSel(); S.filters={}; refreshRows(); setCellSel(125,1,128,3); document.getElementById('gw').scrollTop=24*118"); await t.wait(300);
  const shot = await t.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 700, height: 300, scale: 1 } });
  if (process.env.SHOT) fs.writeFileSync(process.env.SHOT, Buffer.from(shot.result.data, 'base64'));
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
