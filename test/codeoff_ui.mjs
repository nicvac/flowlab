// The generated code hidden: with ?code=off in the address (for all the programs opened in the page, which are saved
// with the option) or with <flowlab-options code="off"/> in the .fprg (only for that program). No Code tab, no
// shortcut, no download of the code; a program without the option shows the code again
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch();
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
const errs = [];
const url = 'file://' + process.cwd() + '/dist/FlowLab.html';
async function page0(q) {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1366, height: 860 } });
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url); await page.waitForTimeout(300);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); });
  await page.goto(url + (q || '')); await page.waitForTimeout(500);
  return page;
}
const codeTab = (page) => page.evaluate(() => { const t = document.querySelector('.tabw[data-tab=code]'); return !!t && getComputedStyle(t).display !== 'none'; });
const codeShown = (page) => page.evaluate(() => { const p = document.querySelector('#pane-code'); return !!p && !p.hidden && getComputedStyle(p).display !== 'none' && !!document.querySelector('#codeOut').textContent.trim(); });
const menuHasDownload = async (page) => { await page.click('#fileBtn'); await page.waitForTimeout(100); const r = await page.evaluate(() => [...document.querySelectorAll('.ctxmenu button')].some((b) => /source code/i.test(b.textContent))); await page.keyboard.press('Escape'); await page.evaluate(() => { const p = document.querySelector('#pop'); if (p) p.hidden = true; }); return r; };

// 1. ?code=off: hidden for every program of the page, and saved with the option
let page = await page0('?code=off');
ok('code=off: no Code tab, no code', !(await codeTab(page)) && !(await codeShown(page)));
await page.keyboard.press('Alt+Digit3'); await page.waitForTimeout(100);
ok('Alt+3 does not show the code', !(await codeShown(page)));
ok('no download of the code in the menu', !(await menuHasDownload(page)));
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadExample('bubble_sort'); }); await page.waitForTimeout(300);
const x1 = await page.evaluate(() => FlowLab.serialize());
ok('another program in the same page: still hidden, and saved with the option', !(await codeTab(page)) && /<flowlab-options code="off"[^>]*\/>/.test(x1));
await page.reload(); await page.waitForTimeout(500);
ok('reloaded: still hidden (code=off stays in the address)', !(await codeTab(page)) && /code=off/.test(page.url()));
await page.close();

// 2. the option in the .fprg: hidden for that program only
page = await page0('');
ok('without the option: Code tab there', await codeTab(page));
await page.evaluate((x) => { FlowLab.state.dirty = false; FlowLab.loadText(x, 'exercise.fprg'); }, x1); await page.waitForTimeout(300);
ok('a .fprg with the option: no Code tab', !(await codeTab(page)) && !(await codeShown(page)) && !(await menuHasDownload(page)));
const x2 = await page.evaluate(() => FlowLab.serialize());
ok('saved again with the option', /<flowlab-options code="off"[^>]*\/>/.test(x2));
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadExample('gcd'); }); await page.waitForTimeout(300);
ok('a program without the option: the code is back', (await codeTab(page)) && (await codeShown(page)) && await menuHasDownload(page) && !/code="off"/.test(await page.evaluate(() => FlowLab.serialize())));
await page.close();
console.log('ERR', errs);
await browser.close();
