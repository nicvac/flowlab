// Bar: the title of the program cut with "…" (whole in the tooltip, a click opens the properties); Import module,
// Examples, Guide, Theme in this order; under "…" when they would make the bar go on two lines, expanded on the
// second line when even "…" does not fit; on narrow screens (bar that scrolls) under "…"
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
const browser = await chromium.launch();
const LONG = 'Stato dello smartphone in base alla temperatura';
const open = async (w) => {
  const page = await browser.newPage({ locale: 'it-IT', viewport: { width: w, height: 700 } });
  await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(400);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
  return page;
};
const info = (page) => page.evaluate(() => {
  const bar = document.querySelector('.bar'), vis = (id) => document.getElementById(id).offsetParent !== null;
  const kids = [...bar.children].filter((c) => c.offsetParent !== null);
  const first = kids[0].getBoundingClientRect();
  return { compact: bar.classList.contains('compact'), more: vis('moreBtn'), xtra: ['modBtn', 'exBtn', 'helpBtn', 'themeBtn'].map(vis),
    oneLine: kids.every((c) => c.getBoundingClientRect().top < first.bottom - 2), order: [...bar.querySelectorAll('.xtra')].map((b) => b.id) };
});
{
  const page = await open(1440);
  // a long title: the area of the title stays as wide as "FlowLab"
  await page.evaluate((n) => { const s = new Event('x'); FlowLab.state.prog.attrs.name = n; }, LONG);
  await page.click('#progName'); await page.waitForTimeout(200);
  const fld = await page.$('.modal input'); if (fld) { await fld.fill(LONG); await page.keyboard.press('Enter'); } await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  const t = await page.evaluate(() => { const b = document.querySelector('#progName'), f = document.querySelector('.brand b'); return { title: b.title, text: b.textContent, w: b.getBoundingClientRect().width, fw: f.getBoundingClientRect().width, cut: b.scrollWidth > b.clientWidth }; });
  ok('title as wide as "FlowLab", cut', Math.abs(t.w - t.fw) < 1.5 && t.cut);
  ok('the whole title in the tooltip', t.title.startsWith(LONG) && t.text === LONG);
  const r = await info(page);
  ok('1440: order Import module, Examples, Guide, Theme', r.order.join() === 'modBtn,exBtn,helpBtn,themeBtn');
  ok('1440: expanded on one line', !r.compact && r.xtra.every(Boolean) && !r.more && r.oneLine);
  await page.click('#progName'); await page.waitForTimeout(250);
  ok('a click on the title opens the properties', await page.evaluate(() => !!document.querySelector('.modal')));
  await page.close();
}
{
  const page = await open(1180);
  const r = await info(page);
  ok('1180: under "…", one line', r.compact && r.more && !r.xtra.some(Boolean) && r.oneLine);
  await page.click('#moreBtn'); await page.waitForTimeout(200);
  const items = await page.$$eval('.ctxmenu button', (bs) => bs.map((b) => b.querySelector('span').textContent));
  ok('"…" menu: the four commands in order', items.join('|') === 'Importa un modulo…|Programmi di esempio|Guida rapida|Cambia tema');
  ok('"…" menu: the icons of the bar before the text', await page.evaluate(() => [...document.querySelectorAll('.ctxmenu button')].every((b, i) => {
    const ic = b.querySelector('.mlab > .mico:first-child svg'), src = document.querySelector('#' + ['modBtn', 'exBtn', 'helpBtn', 'themeBtn'][i] + ' svg');
    return ic && ic.innerHTML === src.innerHTML && ic.getBoundingClientRect().width > 10;
  })));
  await page.screenshot({ path: 'test/out/more_menu.png', clip: { x: 800, y: 0, width: 380, height: 220 } });
  await page.click('.ctxmenu button:nth-child(2)'); await page.waitForTimeout(200);
  ok('Examples opens the list of the examples', await page.evaluate(() => !!document.querySelector('.ctxmenu.examples')));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  const th0 = await page.evaluate(() => document.documentElement.dataset.theme || '');
  await page.click('#moreBtn'); await page.waitForTimeout(150); await page.click('.ctxmenu button:nth-child(4)'); await page.waitForTimeout(150);
  ok('Theme changes the theme', await page.evaluate((a) => (document.documentElement.dataset.theme || '') !== a, th0));
  await page.click('#moreBtn'); await page.waitForTimeout(150); await page.click('.ctxmenu button:nth-child(1)'); await page.waitForTimeout(300);
  ok('Import module opens the dialog', await page.evaluate(() => !!document.querySelector('.modal')));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // wider: expanded again
  await page.setViewportSize({ width: 1440, height: 700 }); await page.waitForTimeout(300);
  const r2 = await info(page);
  ok('resize to 1440: expanded again', !r2.compact && r2.xtra.every(Boolean));
  await page.close();
}
{
  const page = await open(1000);
  const r = await info(page);
  ok('1000: even "…" does not fit → expanded on the second line', !r.compact && r.xtra.every(Boolean) && !r.oneLine);
  await page.close();
}
{
  const page = await open(700);
  const r = await info(page);
  ok('700 (bar that scrolls): under "…"', r.compact && r.more);
  await page.close();
}
await browser.close();
