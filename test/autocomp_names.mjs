// Autocompletion of the names: Ctrl+Space or the small button of the field open the variables (v), the attributes of
// the class (a), the functions of the program and of the modules (f) and the built-in functions (b); the list follows
// what is written; the Assign variable field only variables; the order always v, a, f, b; the help on the
// parameters of a call (functions, methods, built-in functions, constructors) with the parameter being written in bold
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const ok = (n, c) => console.log(`${c ? 'ok  ' : 'FAIL'} ${n}`);
const browser = await chromium.launch();
const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
const wait = (ms = 120) => page.waitForTimeout(ms);
const items = () => page.locator('#acPop:not([hidden]) .acitem').evaluateAll((xs) => xs.map((x) => x.querySelector('.ackind').textContent + ' ' + x.querySelector('.aclabel').textContent));
const sig = () => page.evaluate(() => { const p = document.querySelector('#sigPop'); return p && !p.hidden ? { text: p.textContent, cur: (p.querySelector('.sigcur') || {}).textContent || '' } : null; });
const block = async (title) => { await page.locator('#chart .ins').last().click(); await wait(80); await page.click(`#pop .insbtn[title="${title}"]`); await wait(150); };
await page.evaluate(() => { localStorage.clear(); FlowLab.loadExample('factorial'); FlowLab.showFunc(0); }); await wait(250);

/* Output: Ctrl+Space in the empty field */
await block('Output');
await page.focus('#f_expression'); await page.keyboard.press('Control+Space'); await wait(120);
let it = await items();
ok('Ctrl+Space: variables, functions, built-in functions', it.some((x) => /^v \w+: Intero/.test(x)) && it.some((x) => /^f Fattoriale\(k: Intero\): Intero/.test(x)) && it.some((x) => /^b Len\(s\)/.test(x)) && !it.some((x) => /Main/.test(x)));
ok('order: the variables first', /^v /.test(it[0]));
ok('header', /Nomi che puoi usare/.test(await page.locator('#acPop .achead').textContent()));
await page.keyboard.type('fat'); await wait(100);
it = await items();
ok('typing filters: ' + it.join(' | '), it.length === 1 && /^f Fattoriale/.test(it[0]));
await page.keyboard.press('Enter'); await wait(100);
ok('Enter inserts the name and the parenthesis', (await page.inputValue('#f_expression')) === 'Fattoriale(' && (await page.locator('.modal').count()) === 1);
let s = await sig();
ok('help on the parameters: ' + (s && s.text), s && s.text === 'Fattoriale(k: Intero): Intero' && s.cur === 'k: Intero');
await page.keyboard.type('5) & " - " & Pow(2, '); await wait(100);
s = await sig();
ok('built-in function, second parameter: ' + (s && s.text) + ' [' + (s && s.cur) + ']', s && /^Pow\(/.test(s.text) && s.cur && s.cur !== (s.text.match(/\((\w+)/) || [])[1]);
await page.keyboard.type('3)'); await wait(100);
ok('outside the call: no help', !(await sig()));
// inside a string: nothing
await page.keyboard.type(' & "fa'); await page.keyboard.press('Control+Space'); await wait(100);
ok('inside a string: no list', (await items()).length === 0);
// the button of the field
await page.fill('#f_expression', ''); await page.click('.modal .acbtn'); await wait(120);
ok('the button opens the same list', (await items()).some((x) => /^f Fattoriale/.test(x)));
await page.keyboard.press('Escape'); await wait(80);
ok('Esc closes the list, not the dialog', (await page.locator('.modal').count()) === 1 && (await items()).length === 0);
await page.keyboard.press('Escape'); await wait(120);

/* Call: the functions first */
await block('Chiama');
await page.focus('#f_expression'); await page.keyboard.press('Control+Space'); await wait(120);
it = await items();
ok('Call: the same order v, a, f, b: ' + it.slice(0, 2).join(' | '), /^v /.test(it[0]) && it.findIndex((x) => /^f /.test(x)) < it.findIndex((x) => /^b /.test(x)));
await page.keyboard.press('Escape'); await wait(80); await page.keyboard.press('Escape'); await wait(120);

/* Assign: the variable field only variables, the value field everything */
await block('Assegna');
await page.focus('#f_variable'); await page.keyboard.press('Control+Space'); await wait(120);
it = await items();
ok('Assign, variable: only variables', it.length > 0 && it.every((x) => /^[va] /.test(x)));
await page.keyboard.press('Escape'); await wait(80); await page.keyboard.press('Escape'); await wait(120);

/* Objects: the attributes of the class, the methods, obj.method( and new Class( */
await page.evaluate(() => FlowLab.loadExample('shapes')); await wait(250);
const ai = await page.evaluate(() => FlowLab.state.prog.functions.findIndex((f) => f.name === 'area' && ModelLib.classOf(FlowLab.state.prog, f).name === 'Cerchio'));
await page.evaluate((i) => FlowLab.showFunc(i), ai); await wait(150);
await page.locator('#chart .ins').first().click(); await wait(80); await page.click('#pop .insbtn[title="Assegna"]'); await wait(150);
await page.focus('#f_expression'); await page.keyboard.press('Control+Space'); await wait(120);
it = await items();
ok('in a method: the attributes of the class (a) and its methods (f)', it.some((x) => /^a raggio/.test(x)) && it.some((x) => /^f perimetro\(\)/.test(x)));
await page.keyboard.press('Escape'); await wait(80); await page.keyboard.press('Escape'); await wait(120);
await page.evaluate(() => FlowLab.showFunc(0)); await wait(150);
await block('Output');
await page.locator('#f_expression').pressSequentially('new Rettangolo(3, ', { delay: 15 }); await wait(120);
s = await sig();
ok('new Class(: the constructor, second parameter: ' + (s && s.text), s && /^new Rettangolo\(/.test(s.text) && /^h/.test(s.cur));
await page.fill('#f_expression', ''); await page.locator('#f_expression').pressSequentially('d.aggiungi(', { delay: 15 }); await wait(120);
s = await sig();
ok('obj.method(: its parameters: ' + (s && s.text), s && /^aggiungi\(/.test(s.text) && s.cur.length > 0);
await page.keyboard.press('Escape'); await wait(80); await page.keyboard.press('Escape');
console.log('ERR', errs);
await browser.close();
