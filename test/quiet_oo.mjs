// Execution settings with classes and modules: the tree (classes of the program, modules with their classes), the
// icon in the menu of the functions (not in the class diagram), a class renamed keeps its setting, a module imported now is not shown
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
const browser = await chromium.launch();
const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
await page.setInputFiles('#fileInput', ['examples/classroom/Baia_del_Sole.fprg']); await page.waitForTimeout(600);
await page.keyboard.press('Escape');
await page.evaluate(() => FlowLab.showUml()); await page.waitForTimeout(300);
ok('class diagram: no icon', await page.evaluate(() => !document.querySelector('#chart .quiet-mark')));
await page.click('#funcSel'); await page.waitForTimeout(200);
const opts = await page.evaluate(() => [...document.querySelectorAll('#pop .fitem')].map((b) => (b.querySelector('.fquiet svg') ? 'Q ' : '') + b.querySelector('.ftxt').textContent));
ok('menu of the functions: the icon before the methods not shown', opts.some((t) => /^Q getNome/.test(t)) && opts.some((t) => /^missione1/.test(t)) && !opts.some((t) => /^Q Inizio/.test(t)));
await page.keyboard.press('Escape'); await page.waitForTimeout(100);
await page.click('#fileBtn'); await page.waitForTimeout(150);
await page.locator('.ctxmenu button', { hasText: 'Impostazioni di esecuzione' }).click(); await page.waitForTimeout(250);
const tree = await page.$$eval('.ex-tree label.strong', (ls) => ls.map((l) => l.textContent + ':' + (l.querySelector('input').indeterminate ? 'mixed' : l.querySelector('input').checked)));
ok('tree: class of the program, Auto off, the modules off', tree.join('|') === 'Classe BaiaDelSole:true|Classe Auto:false|Modulo Collections:false|Collections:false|Comparator:false|Modulo ArrayList:false|ArrayList<T>:false');
// a click on one method of Auto: Auto becomes mixed, the file keeps the other methods one by one
await page.locator('.ex-tree label', { hasText: 'potenzia(…)' }).click();
ok('one method checked: the class is mixed', await page.evaluate(() => [...document.querySelectorAll('.ex-tree label.strong')].find((l) => l.textContent === 'Classe Auto').querySelector('input').indeterminate));
await page.click('.modal footer .btn.primary'); await page.waitForTimeout(200);
let xml = await page.evaluate(() => FlowLab.serialize());
const hd = (xml.match(/hidden="([^"]*)"/) || [])[1] || '';
ok('saved: Auto one method at a time, potenzia shown', hd.includes('Auto.getNome') && !hd.includes('Auto.potenzia') && !hd.split(';').includes('Auto'));
// rename the class Auto → Macchina: the keys follow
await page.evaluate(() => { const st = FlowLab.state; const c = st.prog.classes.find((k) => k.name === 'Auto'); st.usel = { cls: c.id, kind: 'class' }; FlowLab.render(); });
await page.keyboard.press('F2'); await page.waitForTimeout(250);
await page.fill('.modal #f_cname, .modal input >> nth=0', 'Macchina'); await page.click('.modal footer .btn.primary'); await page.waitForTimeout(300);
xml = await page.evaluate(() => FlowLab.serialize());
const hd2 = (xml.match(/hidden="([^"]*)"/) || [])[1] || '';
ok('class renamed: the keys follow (Macchina.getNome)', hd2.includes('Macchina.getNome') && !hd2.includes('Auto.'));
// a module imported now: not shown
await page.setInputFiles('#fileInput', ['examples/it/times_table.fprg']); await page.waitForTimeout(500);
await page.keyboard.press('Escape');
await page.evaluate(() => { FlowLab.state.dirty = false; });
await page.keyboard.press('Control+i'); await page.waitForTimeout(400);
await page.waitForFunction(() => ![...document.querySelectorAll('.modsrc')].some((d) => /Caricamento/.test(d.innerText)), null, { timeout: 30000 });
await page.evaluate(() => document.querySelectorAll('.modal details').forEach((d) => { d.open = true; })); await page.waitForTimeout(100);
await page.locator('.modsrc .modrow').filter({ has: page.locator('strong', { hasText: /^Stack$/ }) }).locator('button').first().click(); await page.waitForTimeout(400);
xml = await page.evaluate(() => FlowLab.serialize());
ok('a module imported now: its classes not shown', /hidden="Stack"/.test(xml));
console.log('ERR', errs);
await browser.close();
