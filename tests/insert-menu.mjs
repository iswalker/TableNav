import { start } from './harness.mjs';
let fails = 0;
const check = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)); };
const rows = ['a,b,c,d']; for (let i = 1; i <= 10; i++) rows.push(`r${i}a,r${i}b,r${i}c,r${i}d`);
const t = await start({ csv: rows.join('\n') + '\n' });
const menu = () => t.ev("[...document.querySelectorAll('.ctxmenu .ctxitem')].map(e=>e.textContent).join('|')");
const ctx = sel => t.ev(`(function(){const el=document.querySelector(${JSON.stringify(sel)}); const r=el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+5,clientY:r.top+5}));})()`);
try {
  // rows
  await t.ev("clickRN({}, 2); S.rowSel.add(3); S.rowSel.add(4); document.querySelectorAll('tr[data-r]').forEach(tr=>tr.classList.toggle('rs',S.rowSel.has(+tr.dataset.r)))");
  await ctx('td.rn[data-r="3"]');
  check('row menu labels', (await menu()).includes('Insert 3 Rows Before') && (await menu()).includes('Delete 3 Rows'), true);
  await t.ev('insertRow()');
  check('3 blank rows inserted before row 2', await t.ev("JSON.stringify([S.rows.length, S.rows[2][0], S.rows[4][0], S.rows[5][0]])"), '[14,"","","r2a"]');
  await t.ev("clickRN({}, 1)"); await ctx('td.rn[data-r="1"]');
  check('single row label', (await menu()).startsWith('Insert Row Before'), true);
  await t.ev('closePopup()');
  // columns
  await t.ev('setColSel(1,2)'); await ctx('#gh th[data-c="1"]');
  check('col menu labels', (await menu()).includes('Insert 2 Columns Left') && (await menu()).includes('Delete 2 Columns'), true);
  await t.ev('insertColumn()'); await t.ev("(document.querySelector('#gh textarea')||{blur(){}}).blur()");
  check('2 columns inserted at 1', await t.ev("JSON.stringify([S.rows[0].length, S.rows[0].slice(0,5), S.widths.length])"), '[6,["a","Column 2","Column 3","b","c"],6]'.replace('"Column 2","Column 3"','"Column 2","Column 3"'));
  await t.ev('closePopup()');
  // row selection then drag-select: old row highlight must go
  await t.ev("clickRN({}, 5); S.rowSel.add(6); document.querySelectorAll('tr[data-r]').forEach(tr=>tr.classList.toggle('rs',S.rowSel.has(+tr.dataset.r)))");
  check('rows highlighted', await t.ev("document.querySelectorAll('tr.rs').length"), 2);
  await t.ev(`(function(){const td=document.querySelector('#tb td.dc[data-r="9"][data-c="2"]'); td.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,button:0}));})()`);
  await t.ev("document.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}))");
  check('drag-select clears row highlight', await t.ev("JSON.stringify([document.querySelectorAll('tr.rs').length, S.rowSel.size])"), '[0,0]');
} finally { await t.stop(); }
process.exit(fails ? 1 : 0);
