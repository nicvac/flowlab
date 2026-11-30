// Duplicate a function or a method: a copy with a free name (Factorial → Factorial2), the same parameters and blocks, the
// calls to itself renamed (a recursive variant stays recursive); the dialog of the copy opens to rename it. Not for the
// Main and the constructors; also from the class diagram (Shift+D on a method) and from the menu of the start block
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1366, height: 860 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await page.waitForTimeout(400);
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadExample('factorial'); }); await page.waitForTimeout(300);
ok('Main: the button is disabled', await page.$eval('#funcDup', (b) => b.disabled));
await page.evaluate(() => FlowLab.showFunc(1)); await page.waitForTimeout(150);
await page.click('#funcDup'); await page.waitForTimeout(200);
const r = await page.evaluate(() => {
  const fs = FlowLab.state.prog.functions, a = fs[1], b = fs[fs.length - 1];
  const exprs = []; const walk = (arr) => arr.forEach((s) => { for (const k of ['expression', 'variable']) if (s[k]) exprs.push(s[k]); for (const v of Object.values(s)) if (Array.isArray(v) && v.length && v[0] && v[0].kind) walk(v); });
  walk(b.body);
  return { n: fs.length, name: b.name, params: JSON.stringify(b.params) === JSON.stringify(a.params), type: b.type === a.type, blocks: JSON.stringify(b.body).length > 50, ids: b.id !== a.id && b.body[0].id !== a.body[0].id, exprs, open: FlowLab.state.fi === fs.length - 1, dlg: document.querySelector('.modal #f_fname') && document.querySelector('.modal #f_fname').value };
});
ok(`copy: ${r.name}, ${r.n} functions, dialog with «${r.dlg}»`, r.n === 3 && r.name === 'Factorial2' && r.params && r.type && r.blocks && r.ids && r.open && r.dlg === 'Factorial2');
ok('the recursive call calls the copy: ' + r.exprs.filter((x) => /factorial/i.test(x)).join(' | '), r.exprs.some((x) => /Factorial2\(/.test(x)) && !r.exprs.some((x) => /Factorial\(/.test(x)));
// renamed in the dialog
await page.fill('#f_fname', 'FactorialLoop'); await page.click('.modal footer .btn.primary'); await page.waitForTimeout(200);
ok('renamed in its dialog, the recursive call follows', await page.evaluate(() => FlowLab.state.prog.functions[2].name === 'FactorialLoop' && /FactorialLoop\(k - 1\)/.test(JSON.stringify(FlowLab.state.prog.functions[2].body))));
// a second copy of Factorial: Factorial2 is free again → Factorial2; a copy of Factorial2 → Factorial3
await page.evaluate(() => FlowLab.showFunc(1)); await page.waitForTimeout(100);
await page.keyboard.press('Shift+D'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
await page.keyboard.press('Shift+D'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
ok('Shift+D, names: ' + (await page.evaluate(() => FlowLab.state.prog.functions.map((f) => f.name).join(', '))), (await page.evaluate(() => FlowLab.state.prog.functions.map((f) => f.name).join(','))) === 'Main,Factorial,FactorialLoop,Factorial2,Factorial3');
// the program still runs; undo removes the copy
await page.click('#runBtn');
const runOk = await page.waitForFunction(() => !document.querySelector('#conInput').disabled || /End of program/.test(document.querySelector('#conOut').innerText), null, { timeout: 10000 }).then(() => true, () => false);
if (await page.evaluate(() => !document.querySelector('#conInput').disabled)) { await page.fill('#conInput', '5'); await page.keyboard.press('Enter'); }
await page.waitForFunction(() => /End of program/.test(document.querySelector('#conOut').innerText), null, { timeout: 10000 }).catch(() => {});
ok('the program runs: ' + (await page.innerText('#conOut')).split('\n').filter((x) => /120/.test(x)).join(''), runOk && /120/.test(await page.innerText('#conOut')));
await page.keyboard.press('Control+z'); await page.waitForTimeout(150);
ok('undo removes the last copy', await page.evaluate(() => FlowLab.state.prog.functions.length === 4));
// objects: a method from the class diagram, in the same class; constructors cannot
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadExample('bank_account'); }); await page.waitForTimeout(300);
await page.evaluate(() => FlowLab.showUml()); await page.waitForTimeout(200);
const m = await page.evaluate(() => { const f = FlowLab.state.prog.functions.find((x) => x.cls && !x.ctor && x !== FlowLab.state.prog.functions[0] && !x.module); FlowLab.state.usel = { cls: f.cls, kind: 'method', fid: f.id }; FlowLab.render(); return { name: f.name, cls: f.cls }; });
await page.waitForTimeout(150);
await page.keyboard.press('Shift+D'); await page.waitForTimeout(250);
const mm = await page.evaluate((cls) => { const fs = FlowLab.state.prog.functions, b = fs[fs.length - 1]; return { name: b.name, same: b.cls === cls, dlg: !!document.querySelector('.modal') }; }, m.cls);
ok(`method ${m.name} → ${mm.name}, same class, dialog`, mm.name === m.name.replace(/\d+$/, '') + '2' && mm.same && mm.dlg);
await page.keyboard.press('Escape');
const ct = await page.evaluate(() => { const f = FlowLab.state.prog.functions.find((x) => x.ctor); if (!f) return null; FlowLab.state.usel = { cls: f.cls, kind: 'method', fid: f.id }; FlowLab.render(); return document.querySelector('#funcDup').disabled; });
ok('constructor: the button is disabled', ct === true);
console.log('ERR', errs); await browser.close();
