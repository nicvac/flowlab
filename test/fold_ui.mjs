// Folding the regions of the blocks (the body of a loop, each branch of an If, each part of a Try), like in the editors:
// the − at the start of a region folds it into a dashed box «⋯ n hidden blocks», a click on the box opens it; − and + on
// the selected block or on the whole diagram; the program that enters a folded region opens it; only in the session
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await page.waitForTimeout(400);
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadExample('bubble_sort'); }); await page.waitForTimeout(300);
const fn = await page.evaluate(() => FlowLab.state.prog.functions.findIndex((f) => /sort|ordina/i.test(f.name)));
await page.evaluate((i) => FlowLab.showFunc(i), fn); await page.waitForTimeout(200);
const info = () => page.evaluate(() => ({ shapes: document.querySelectorAll('#chart .shape').length, btns: [...document.querySelectorAll('#chart .foldbtn')].map((b) => b.dataset.fold), boxes: [...document.querySelectorAll('#chart .foldbox')].map((b) => b.textContent), h: +document.querySelector('#chart svg').dataset.h, folded: [...FlowLab.state.folded] }));
const a = await info();
ok(`buttons on the regions: ${a.btns.length} (${a.btns.map((k) => k.split(':').slice(1).join(':')).join(', ')})`, a.btns.length >= 3 && a.boxes.length === 0);
// fold the body of the outer loop
const outer = a.btns[0];
await page.click(`#chart .foldbtn[data-fold="${outer}"]`); await page.waitForTimeout(150);
const b = await info();
ok(`folded: ${b.shapes} blocks instead of ${a.shapes}, box «${b.boxes[0]}», height ${b.h} < ${a.h}`, b.shapes < a.shapes && b.boxes.length === 1 && /\d+ hidden blocks/.test(b.boxes[0]) && b.h < a.h);
await page.screenshot({ path: 'test/fold1.png', clip: { x: 0, y: 40, width: 1000, height: 520 } });
// a click on the box opens it
await page.click('#chart .foldbox'); await page.waitForTimeout(150);
const c = await info();
ok('a click on the box opens it', c.shapes === a.shapes && c.boxes.length === 0);
// − without a selection: all folded; + : all open
await page.click('#canvasWrap', { position: { x: 30, y: 400 } }); await page.keyboard.press('Escape');
await page.keyboard.press('-'); await page.waitForTimeout(150);
const d = await info();
ok(`− folds the whole diagram: ${d.boxes.length} box(es), ${d.folded.length} regions folded`, d.boxes.length >= 1 && d.folded.length >= 3);
await page.keyboard.press('+'); await page.waitForTimeout(150);
ok('+ opens all', (await info()).boxes.length === 0 && (await info()).folded.length === 0);
// If: each branch separately (the inner If of the bubble sort)
const ifk = a.btns.filter((k) => /:then$|:else$/.test(k));
if (ifk.length) {
  await page.click(`#chart .foldbtn[data-fold="${ifk[0]}"]`); await page.waitForTimeout(150);
  const e1 = await info();
  ok(`one branch of the If folded alone (${ifk[0].split(':')[1]}), the other open`, e1.folded.length === 1 && e1.boxes.length === 1);
  await page.click('#chart .foldbox'); await page.waitForTimeout(100);
} else ok('If branch found', false);
// the program enters a folded region: it opens
await page.click(`#chart .foldbtn[data-fold="${outer}"]`); await page.waitForTimeout(100);
await page.evaluate(() => { const s = document.querySelector('#speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
await page.evaluate(() => FlowLab.showFunc(0)); await page.waitForTimeout(100);
await page.keyboard.press('F10'); await page.waitForTimeout(150);
let opened = false;
for (let k = 0; k < 80 && !opened; k++) {
  await page.keyboard.press('F10'); await page.waitForTimeout(60);
  opened = await page.evaluate((key) => !FlowLab.state.folded.has(key), outer);
}
const inSort = await page.evaluate((i) => FlowLab.state.fi === i, fn);
ok('stepping into the folded loop opens it', opened && inSort);
await page.click('#stopBtn').catch(() => {});
// menu of a block: Fold / Unfold
await page.waitForTimeout(200);
const loopId = outer.split(':')[0];
await page.click(`#chart .shape[data-id="${loopId}"]`, { button: 'right' }); await page.waitForTimeout(100);
const m1 = await page.evaluate(() => [...document.querySelectorAll('.ctxmenu button span')].map((x) => x.textContent));
ok('menu of the loop: ' + m1.slice(0, 3).join(', '), m1.includes('Fold'));
await page.click('.ctxmenu button:has-text("Fold")'); await page.waitForTimeout(150);
ok('Fold from the menu, the loop stays selected', (await info()).boxes.length === 1 && await page.evaluate((id) => FlowLab.state.sel === id, loopId));
// a block selected inside a region that gets folded: the selection goes to the block that contains it
await page.keyboard.press('+'); await page.waitForTimeout(100);
const inner = await page.evaluate((i) => { const f = FlowLab.state.prog.functions[i]; const loop = f.body.find((s) => s.kind === 'for' || s.kind === 'while'); return { loop: loop.id, child: loop.body[0].id }; }, fn);
await page.click(`#chart .shape[data-id="${inner.child}"]`); await page.waitForTimeout(100);
await page.click(`#chart .foldbtn[data-fold="${inner.loop}:body"]`); await page.waitForTimeout(150);
ok('the selection inside goes to the loop, the region stays folded', await page.evaluate((x) => FlowLab.state.sel === x.loop && FlowLab.state.folded.has(x.loop + ':body'), inner));
// the PDF is always unfolded: its diagrams have no dashed boxes, also with folded regions on the sheet
await page.keyboard.press('Escape'); await page.click('#canvasWrap', { position: { x: 30, y: 400 } }); await page.keyboard.press('Escape');
await page.keyboard.press('-'); await page.waitForTimeout(150);
await page.evaluate(() => {
  window.__svgs = [];
  const f0 = RenderLib.Renderer.prototype.func;
  RenderLib.Renderer.prototype.func = function (...a) { const out = f0.apply(this, a); window.__svgs.push(out.svg); return out; };
  window.showSaveFilePicker = undefined;
});
const dl = page.waitForEvent('download', { timeout: 30000 });
await page.click('#fileBtn'); await page.click('#pop button:has-text("PDF")');
await dl;
const pdf = await page.evaluate(() => ({ n: window.__svgs.length, boxes: window.__svgs.filter((x) => x.includes('foldbox')).length, onSheet: !!document.querySelector('#chart .foldbox') }));
ok(`PDF: ${pdf.n} diagrams, none folded (the sheet still folded)`, pdf.n >= 2 && pdf.boxes === 0 && pdf.onSheet);
// the image (SVG) is the diagram as it is on the sheet: folded boxes, without the buttons −; also from the Compact view
for (const compact of [false, true]) {
  if (compact) { await page.click('#canvasWrap', { position: { x: 30, y: 400 } }); await page.keyboard.press('Escape'); await page.keyboard.press('Shift+K'); await page.waitForTimeout(200); }
  const dl2 = page.waitForEvent('download', { timeout: 20000 });
  await page.keyboard.press('Control+Shift+G');
  const svg = fs.readFileSync(await (await dl2).path(), 'utf8');
  ok(`image${compact ? ' (Compact view)' : ''}: folded as on the sheet`, svg.includes('foldbox') && /\.foldbtn\{display:none\}/.test(svg) && await page.evaluate(() => !!document.querySelector('#chart .foldbox')));
}
// not saved in the file
ok('not in the .fprg', !/fold/i.test(await page.evaluate(() => FlowLab.serialize())));
console.log('ERR', errs); await browser.close();
