// Execution settings: the functions whose execution is not shown. With Run they are run (same results) without being
// followed: the block of the call stays lit, the diagram stays on the caller; Step goes into them; a breakpoint inside
// stops; the icon of the instant speed on their start, the same icon before their name in the menu of the functions;
// saved in <flowlab-options hidden>; the key follows a rename; a module imported now is not shown
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
global.ExprLib = require('../src/expr.js');
const M = global.ModelLib = require('../src/model.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
fs.mkdirSync('test/out', { recursive: true });
const p = M.newProgram();
p.functions[0].body = [
  S('declare', { name: 'a', type: 'Integer' }), S('assign', { variable: 'a', expression: '1' }),
  S('assign', { variable: 'a', expression: 'doppio(a)' }),
  S('assign', { variable: 'a', expression: 'doppio(a)' }),
  S('output', { expression: '"a = " & a' }),
];
const f = M.makeFunction('doppio', { type: 'Integer', variable: 'r', params: [{ name: 'x', type: 'Integer' }] });
f.body = [S('declare', { name: 'r', type: 'Integer' }), S('assign', { variable: 'r', expression: 'x' }), S('assign', { variable: 'r', expression: 'r + x' })];
p.functions.push(f);
p.hidden = ['doppio'];
const xml = M.serializeFprg(p);
fs.writeFileSync('test/out/quiet.fprg', xml);
ok('file: <flowlab-options hidden="doppio">', /<flowlab-options hidden="doppio"\/>/.test(xml));
ok('file: the Main and the keys of deleted functions are not saved', M.quietList({ ...p, hidden: ['doppio', 'gone', 'Main'] }).join() === 'doppio');

const browser = await chromium.launch();
const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
await page.setInputFiles('#fileInput', ['test/out/quiet.fprg']); await page.waitForTimeout(400);
// Medium speed: watch which function is in view and which block is lit at each moment
await page.evaluate(() => { const sp = document.querySelector('#speed'); sp.value = 1; sp.dispatchEvent(new Event('input')); });
const ids = await page.evaluate(() => ({ main: FlowLab.state.prog.functions[0].body.map((b) => b.id), f: FlowLab.state.prog.functions[1].body.map((b) => b.id) }));
await page.evaluate(() => { window.__seen = []; window.__lit = new Set(); const o = new MutationObserver(() => { window.__seen.push(FlowLab.state.fi); document.querySelectorAll('#chart .shape.exec').forEach((e) => window.__lit.add(e.dataset.id)); }); o.observe(document.querySelector('#chart'), { subtree: true, childList: true, attributes: true }); });
await page.click('#runBtn');
await page.waitForFunction(() => FlowLab.run.state === 'done', null, { timeout: 20000 });
const r = await page.evaluate(() => ({ seen: [...new Set(window.__seen)], lit: [...window.__lit], out: document.querySelector('#conOut').innerText, steps: FlowLab.run.steps }));
ok('Run: the result is the same (a = 4)', /a = 4/.test(r.out));
ok('Run: the diagram never goes into doppio', r.seen.every((i) => i === 0));
ok('Run: no block of doppio lit', !r.lit.some((x) => ids.f.includes(x)));
ok('Run: the steps of doppio are run (counted)', r.steps >= 11);
// lit while inside: the call
await page.evaluate(() => { const sp = document.querySelector('#speed'); sp.value = 0; sp.dispatchEvent(new Event('input')); });
// Step: goes into doppio
await page.click('#stepBtn'); await page.waitForTimeout(150);
for (let i = 0; i < 8; i++) { const fi = await page.evaluate(() => FlowLab.state.fi); if (fi === 1) break; await page.click('#stepBtn'); await page.waitForTimeout(200); }
ok('Step: goes into doppio', (await page.evaluate(() => FlowLab.state.fi)) === 1);
// Continue from inside: the rest goes on without showing doppio, the program ends
await page.click('#runBtn');
await page.waitForFunction(() => FlowLab.run.state === 'done', null, { timeout: 20000 });
ok('Continue from inside: to the end', /a = 4/.test(await page.evaluate(() => document.querySelector('#conOut').innerText)));
await page.click('#stopBtn').catch(() => {});
// icons: start of doppio, beside the menu of the functions
await page.evaluate(() => FlowLab.showFunc(1)); await page.waitForTimeout(200);
ok('icon on the start of doppio', await page.evaluate(() => !!document.querySelector('#chart .quiet-mark')));
await page.click('#funcSel'); await page.waitForTimeout(200);
ok('menu of the functions: the icon before doppio, not before the Main', await page.evaluate(() => [...document.querySelectorAll('#pop .fitem')].map((b) => (b.querySelector('.fquiet svg') ? 'Q ' : '') + b.querySelector('.ftxt').textContent).join('|') === 'Inizio (principale)|Q doppio(x)'));
await page.keyboard.press('Escape'); await page.waitForTimeout(100);
await page.evaluate(() => FlowLab.showFunc(0)); await page.waitForTimeout(200);
ok('no icon for the Main', await page.evaluate(() => !document.querySelector('#chart .quiet-mark')));
// Execution settings from the File menu: check doppio again
await page.click('#fileBtn'); await page.waitForTimeout(150);
await page.locator('.ctxmenu button', { hasText: 'Impostazioni di esecuzione' }).click(); await page.waitForTimeout(250);
const rows = await page.$$eval('.ex-tree label', (ls) => ls.map((l) => l.textContent + ':' + l.querySelector('input').checked));
ok('the window: the functions of the program, doppio not checked', rows.join('|') === 'Funzioni del programma:false|doppio(…):false');
ok('the window: the two speeds', await page.locator('.modal #f_pspeed').count() === 1 && await page.locator('.modal #f_pstagespeed').count() === 1);
await page.locator('.ex-tree label', { hasText: 'doppio' }).click();
await page.click('.modal footer .btn.primary'); await page.waitForTimeout(200);
ok('checked again: not in the file', !/hidden=/.test(await page.evaluate(() => FlowLab.serialize())));
await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
ok('Undo: not shown again', /hidden="doppio"/.test(await page.evaluate(() => FlowLab.serialize())));
// from Program properties
await page.click('#progName'); await page.waitForTimeout(200);
await page.locator('.modal .propex .btn').click(); await page.waitForTimeout(200);
ok('from Program properties: the window opens', (await page.locator('.modal h2', { hasText: 'Impostazioni di esecuzione' }).count()) === 1);
await page.keyboard.press('Escape'); await page.waitForTimeout(100); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
// a breakpoint inside doppio stops there also with Run
await page.evaluate(() => { const f = FlowLab.state.prog.functions[1]; f.body[2].breakpoint = true; });
const xml2 = await page.evaluate(() => FlowLab.serialize());
await page.evaluate((x) => FlowLab.loadText(x, 'q.fprg'), xml2.replace('<assign variable="r" expression="r + x"/>', '<breakpoint expression="" always="True"/><assign variable="r" expression="r + x"/>')); await page.waitForTimeout(300);
await page.evaluate(() => { const sp = document.querySelector('#speed'); sp.value = 1; sp.dispatchEvent(new Event('input')); });
await page.click('#runBtn');
await page.waitForFunction(() => FlowLab.run.state !== 'running', null, { timeout: 20000 }); await page.waitForTimeout(200);
ok('a breakpoint in doppio stops there (in view)', (await page.evaluate(() => FlowLab.run.state)) === 'paused' && (await page.evaluate(() => FlowLab.state.fi)) === 1);
await page.click('#stopBtn'); await page.waitForTimeout(150);
console.log('ERR', errs);
await browser.close();
