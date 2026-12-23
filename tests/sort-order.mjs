// "Set Sort Order" view: layout, drag columns in/out, direction arrows, held rows + Reapply, exit, undo,
// persistence and save-while-open.   node tests/sort-order.mjs
import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const csv = 'Program,Blend,Qty,Note\nB,x,3,n1\nA,y,1,n2\nB,a,2,n3\nA,x,5,n4\n,z,9,n5\n';
const t = await start({ csv });
const mouse = (type, x, y, buttons = 1) => t.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1 });
const box = sel => t.ev(`(function(){const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,r:r.right,w:r.width};})()`);
// drag a header onto a vertical edge (x = left/right edge of the target header)
const dragHdr = async (fromC, toC, side) => {
  const a = await box(`#gh th[data-c="${fromC}"] .hn`), b = await box(`#gh th[data-c="${toC}"]`);
  const x1 = side === 'right' ? b.r - 1 : b.l + 1;
  await mouse('mouseMoved', a.x, a.y, 0); await mouse('mousePressed', a.x, a.y);
  for (let i = 1; i <= 6; i++) { await mouse('mouseMoved', a.x + (x1 - a.x) * i / 6, a.y); await t.wait(40); }
  await mouse('mouseReleased', x1, a.y, 0); await t.wait(200);
};
const hdr = () => t.ev('JSON.stringify(S.rows[0])');
const order = () => t.ev('JSON.stringify(vis)');
const sortOrder = () => t.ev('JSON.stringify(S.sortOrder)');
const brf = () => t.ev("(function(){const b=document.getElementById('brf');return [b.disabled,b.classList.contains('pri')]})()");
try {
  // ---- toolbar ----
  check('toolbar order + separators', await t.ev("Array.from(document.getElementById('toolbar').children).slice(0,10).map(e=>e.id||e.className).join(',')"), 'bsv,bsa,sep,bcf,brf,bso,sep,binsp,sep,bvc');
  check('button label', await t.ev("document.getElementById('bso').textContent.trim()"), '⇅ Set Sort Order');

  // ---- open the view ----
  const widths0 = await t.ev('JSON.stringify(S.widths)');
  await t.ev("document.getElementById('bso').click()");
  check('active (blue) while open', await t.ev("document.getElementById('bso').classList.contains('pri')"), true);
  check('layout: zone, blank, then the data', await hdr(), '["Drag Columns Here","","Program","Blend","Qty","Note"]');
  check('zone header cell text', await t.ev("document.querySelector('#gh th[data-c=\"0\"]').textContent.trim()"), 'Drag Columns Here');
  check('unfiltered, original row order', await order(), '[1,2,3,4,5]');
  check('no direction buttons yet', await t.ev("document.querySelectorAll('.sd').length"), 0);
  check('counter ignores the 2 extra columns', await t.ev("document.getElementById('sc').textContent"), '4 cols');

  // ---- drag Program into the zone ----
  await dragHdr(2, 0, 'right');
  check('Program moved into the sorted section', await hdr(), '["Program","","Blend","Qty","Note"]');
  check('placeholder column gone once something is sorted', await t.ev("document.querySelectorAll('th.xz, td.xz').length"), 0);
  check('rows re-shuffled live (blank last)', await order(), '[2,4,1,3,5]');
  check('one direction button, ascending', await t.ev("Array.from(document.querySelectorAll('.sd')).map(b=>b.textContent)"), ['▲']);
  check('data moved with its header', await t.ev("JSON.stringify(S.rows.slice(1).map(r=>r[0]+r[2]))"), '["Bx","Ay","Ba","Ax","z"]');

  // ---- drag Blend in after Program ----
  await dragHdr(2, 0, 'right');
  check('Blend is second in the hierarchy', await hdr(), '["Program","Blend","","Qty","Note"]');
  check('two-level order', await order(), '[4,2,3,1,5]');

  // ---- flip Blend to descending ----
  await t.ev("document.querySelector('#gh th[data-c=\"1\"] .sd').click()");
  check('arrow now points down', await t.ev("Array.from(document.querySelectorAll('.sd')).map(b=>b.textContent)"), ['▲', '▼']);
  check('re-shuffled on arrow click', await order(), '[2,4,1,3,5]');

  // ---- an edit does not re-shuffle; Reapply lights up ----
  check('Reapply idle before edit', await brf(), [true, false]);
  await t.ev("editCell(2,0)"); await t.ev("document.querySelector('.ce').value='Z'"); await t.key('Enter');
  check('edited row stays put', await order(), '[2,4,1,3,5]');
  check('Reapply enabled + blue', await brf(), [false, true]);
  await t.ev("document.getElementById('brf').click()");
  check('Reapply moves it into place', await order(), '[4,1,3,2,5]');
  check('Reapply idle again', await brf(), [true, false]);

  // ---- column structure is locked in this view ----
  await t.ev('addColumn()');
  check('add column blocked', await t.ev('S.rows[0].length'), 5);

  // ---- leave: normal layout, edits kept, sort order stored ----
  await t.ev("document.getElementById('bso').click()");
  check('inactive after leaving', await t.ev("document.getElementById('bso').classList.contains('pri')"), false);
  check('original columns back', await hdr(), '["Program","Blend","Qty","Note"]');
  check('edit written back to the right column', await t.ev("S.rows[2][0]"), 'Z');
  check('column widths back to what they were', await t.ev('JSON.stringify(S.widths)'), widths0);
  check('sort order stored', await sortOrder(), '[{"c":0,"dir":"asc"},{"c":1,"dir":"desc"}]');
  check('main view is sorted by it', await order(), '[4,1,3,2,5]');
  check('no arrows on the default-sort columns outside the view', await t.ev("Array.from(document.querySelectorAll('#gh .hn')).slice(0,2).map(e=>e.textContent)"), ['Program', 'Blend']);
  await t.ev("S.sort={c:2,dir:'desc'}; buildGrid()");
  check('an ad-hoc header sort still shows its arrow', await t.ev("document.querySelectorAll('#gh .hn')[2].textContent"), 'Qty ▼');
  await t.ev("S.sort=null; buildGrid()");
  check('dirty after the edit', await t.ev('S.dirty'), true);
  await t.key('z', { ctrl: true });
  check('one Ctrl-Z undoes the edit made in the view', await t.ev("S.rows[2][0]"), 'A');
  check('sort order survives undo', await sortOrder(), '[{"c":0,"dir":"asc"},{"c":1,"dir":"desc"}]');

  // ---- persisted across a restart ----
  await t.wait(600);
  check('remembered in the app cache', JSON.stringify(Object.values(t.vs.data)[0]?.sortOrder), '[{"c":0,"dir":"asc"},{"c":1,"dir":"desc"}]');
  await t.reload();
  check('applied again after restart', [await sortOrder(), await order()], ['[{"c":0,"dir":"asc"},{"c":1,"dir":"desc"}]', '[2,4,1,3,5]']);

  // ---- Save from inside the view writes the real column order ----
  await t.ev("document.getElementById('bso').click()");
  check('re-opens with the stored order', await hdr(), '["Program","Blend","","Qty","Note"]');
  await t.ev("editCell(1,3)"); await t.ev("document.querySelector('.ce').value='99'"); await t.key('Enter');
  await t.ev("saveFile(false)"); await t.wait(400);
  check('save left the view', await t.ev('sortViewOpen'), false);
  const body = t.saved['C:\\test\\sample.csv'] || '';
  check('saved CSV has the original column order', body.split(/\r?\n/)[0], 'Program,Blend,Qty,Note');
  check('saved CSV has the edit', body.split(/\r?\n/)[1], 'B,x,99,n1');

  // ---- clearing the sort order forgets it ----
  await t.ev("document.getElementById('bso').click()");
  await dragHdr(0, 3, 'right');   // Program out to the right of the separator
  await dragHdr(0, 3, 'right');   // Blend out too
  check('both columns removed from the sort', await t.ev('JSON.stringify(SO.order)'), '[]');
  check('placeholder column is back when the last one leaves', await hdr(), '["Drag Columns Here","","Program","Blend","Qty","Note"]');
  await t.ev('clearColSel(); updateStatus()');
  check('counter still ignores the extra columns', await t.ev("document.getElementById('sc').textContent"), '4 cols');
  // undo history can't be applied across a layout change: edit, then re-lay-out, then Ctrl-Z must not scramble data
  await t.ev("editCell(1,4)"); await t.ev("document.querySelector('.ce').value='Q1'"); await t.key('Enter');   // Qty
  await dragHdr(2, 0, 'right');
  await t.key('z', { ctrl: true });
  check('Ctrl-Z after a re-layout leaves the layout intact', [await hdr(), await t.ev('S.rows.every(r=>r.length===S.rows[0].length)')], ['["Program","","Blend","Qty","Note"]', true]);
  check('...and the data in the right columns', await t.ev('JSON.stringify([S.rows[1][0],S.rows[1][2],S.rows[1][3]])'), '["B","x","Q1"]');
  await dragHdr(0, 3, 'right');
  await t.ev("document.getElementById('bso').click()");
  check('no sort order, natural row order', [await sortOrder(), await order()], ['[]', '[1,2,3,4,5]']);
  await t.wait(600);
  check('cache entry dropped', Object.keys(t.vs.data).length, 0);
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
