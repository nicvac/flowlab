// The dialogs can be moved by dragging their title bar (the block dialog, the new class, any other); the title bar stays
// inside the window; the buttons of the title bar still work
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1366, height: 860 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await page.waitForTimeout(400);
const box = () => page.locator('.modal').boundingBox();
async function drag(dx, dy) {
  const h = await page.locator('.modal header h2').boundingBox();
  await page.mouse.move(h.x + 10, h.y + h.height / 2); await page.mouse.down();
  await page.mouse.move(h.x + 10 + dx / 2, h.y + h.height / 2 + dy / 2); await page.mouse.move(h.x + 10 + dx, h.y + h.height / 2 + dy); await page.mouse.up();
}
// the dialog of a new block
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadExample('bubble_sort'); }); await page.waitForTimeout(300);
const ins = await page.$$('#chart .ins'); await ins[0].click();
await page.click('.insbtn[title="Output"]'); await page.waitForTimeout(150);
let a = await box(); await drag(-300, -120); let b = await box();
ok(`block dialog moved by ${Math.round(b.x - a.x)}, ${Math.round(b.y - a.y)}`, Math.abs(b.x - a.x + 300) < 2 && Math.abs(b.y - a.y + 120) < 2);
// still usable: typing and Enter
await page.fill('#f_expression', '"moved"'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
ok('the moved dialog still works', !(await page.isVisible('.modal')) && await page.locator('#chart .shape[data-kind=output] text', { hasText: 'moved' }).count() === 1);
// the title bar stays inside the window
await (await page.$$('#chart .ins'))[0].click(); await page.click('.insbtn[title="Output"]'); await page.waitForTimeout(150);
await drag(-2000, -2000); b = await box();
const hb = await page.locator('.modal header').boundingBox();
ok(`dragged far away: stays reachable (${Math.round(b.x)}, ${Math.round(b.y)})`, hb.y >= -1 && b.x + b.width >= 79);
// the close button of the title bar still closes
await page.click('.modal header .iconbtn'); await page.waitForTimeout(100);
ok('the ✕ still closes', !(await page.isVisible('.modal')));
// a new class (class diagram)
await page.evaluate(() => FlowLab.showUml()); await page.waitForTimeout(300);
await page.click('#canvasWrap', { position: { x: 40, y: 300 } }); await page.keyboard.press('n');
const addCls = true;
await page.waitForTimeout(200);
if (addCls && await page.isVisible('.modal')) {
  a = await box(); await drag(250, 80); b = await box();
  ok(`new class dialog moved by ${Math.round(b.x - a.x)}, ${Math.round(b.y - a.y)}`, Math.abs(b.x - a.x - 250) < 2 && Math.abs(b.y - a.y - 80) < 2);
  await page.keyboard.press('Escape');
} else ok('new class dialog found', false);
console.log('ERR', errs); await browser.close();
