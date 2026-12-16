// Variables panel and windows of the values in step with the program: during the run, at the stop (also at the
// Instant speed), at a new run (nothing of the previous run stays: the windows of the arrays empty and fill again,
// the windows of the objects of a variable follow its new object, the others close)
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
global.ExprLib = require('../src/expr.js');
const M = global.ModelLib = require('../src/model.js');
const { MODULES } = require('../tools/modules.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
fs.mkdirSync('test/out', { recursive: true });
// a long loop (Instant: the panel is redrawn only now and then)
const lp = M.newProgram();
lp.functions[0].body = [S('declare', { name: 'i', type: 'Integer' }), S('assign', { variable: 'i', expression: '0' }),
  S('while', { expression: 'i >= 0', body: [S('assign', { variable: 'i', expression: 'i + 1' })] })];
fs.writeFileSync('test/out/vs_loop.fprg', M.serializeFprg(lp));
// objects
// (a program with classes, as one with a module of the library)
const mod = MODULES.find((x) => x.id === 'ArrayList'), op = mod.make();
for (const c of op.classes) if (c !== M.mainClass(op) && !c.module) c.module = { name: mod.id, src: `lib:${mod.topic}/${mod.id}` };
const node = M.makeClass('Node', { attributes: [M.makeAttribute({ name: 'val', type: 'Integer', visibility: 'public' }), M.makeAttribute({ name: 'next', type: 'Node', visibility: 'public' })], x: 600, y: 40 });
op.classes.push(node);
op.functions[0].body = [S('declare', { name: 'a', type: 'Node' }), S('declare', { name: 'x', type: 'Integer' }),
  S('assign', { variable: 'a', expression: 'new Node()' }), S('assign', { variable: 'a.val', expression: '1' }),
  S('assign', { variable: 'a.next', expression: 'new Node()' }), S('assign', { variable: 'a.next.val', expression: '2' }),
  S('input', { variable: 'x' }), S('assign', { variable: 'a.val', expression: 'x' })];
fs.writeFileSync('test/out/vs_obj.fprg', M.serializeFprg(op));

const browser = await chromium.launch();
const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
const showVars = () => page.evaluate(() => document.querySelector('button[role="tab"][data-tab="vars"]').click());
const instant = () => page.evaluate(() => { const sp = document.querySelector('#speed'); sp.value = sp.max; sp.dispatchEvent(new Event('input')); });
const waitIn = () => page.waitForFunction(() => ['input', 'done'].includes(FlowLab.run.state), null, { timeout: 60000 }).then(() => page.waitForTimeout(250));
const send = async (t) => { await page.fill('#conInput', String(t)); await page.press('#conInput', 'Enter'); await page.waitForTimeout(50); await waitIn(); };
const panel = () => page.evaluate(() => { const o = {}; document.querySelectorAll('#varsBody table.vars > tbody > tr').forEach((tr) => { const td = tr.querySelectorAll('td'); if (td.length === 3) o[td[0].innerText.trim().split(/\s/)[0]] = td[2].innerText.trim().replace(/^"|"$/g, ''); }); return o; });
const real = () => page.evaluate(() => { const it = FlowLab.run.interp; const st = ['running', 'paused', 'input'].includes(FlowLab.run.state) ? it.stack : [FlowLab.run.mainFrame]; const o = {}; for (const c of st[st.length - 1].vars.values()) o[c.name] = c.array ? c.items.length + ' elementi' : c.value === undefined ? 'nessun valore' : String(c.value.v); return o; });
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const win = () => page.evaluate(() => [...document.querySelectorAll('.avwin')].map((w) => ({ state: w.querySelector('.av-state').textContent, cells: [...w.querySelectorAll('.av-c')].sort((a, b) => a.dataset.off - b.dataset.off).map((c) => c.textContent).join(',') })));
const realV = () => page.evaluate(() => { const c = FlowLab.run.interp.stack.length ? FlowLab.run.interp.stack[0].vars.get('v') : FlowLab.run.mainFrame.vars.get('v'); return c ? c.items.map((x) => (x === undefined ? '·' : String(x.v))).join(',') : null; });

/* 1. arrays: the example of the class, inserts and deletes */
await page.setInputFiles('#fileInput', ['examples/classroom/Operazioni_vettori_menu_ins+fast_del+fast.fprg']); await page.waitForTimeout(400);
await instant(); await showVars();
await page.click('#runBtn'); await waitIn(); await send(3);
await page.evaluate(() => document.querySelector('#varsBody .avopen').click()); await page.waitForTimeout(300);
let all = true;
for (const [ch, a, b] of [['I', 5, 0], ['J', 7, 1], ['E', 0, null], ['F', 1, null]]) {
  await send(ch); if (a !== null) await send(a); if (b !== null) await send(b);
  const w = await win();
  all = all && same(await panel(), await real()) && w[0].cells === await realV();
}
ok('during the run: panel and window of V as the program', all);
await page.click('#stopBtn'); await page.waitForTimeout(300);
const kept = (await win())[0].cells;
ok('after the run: the values of the last run stay', kept === (await realV()) && kept.startsWith('7'));
await page.click('#runBtn'); await waitIn();
let w = await win(), p = await panel();
ok('new run: the window of V empties, waiting for the declaration', w.length === 1 && /^[·,]+$/.test(w[0].cells) && w[0].state === 'in attesa della dichiarazione');
ok('new run: the panel without the old values', p.N === 'nessun valore' && !('V' in p));
await send(2);
w = await win();
ok('V declared again: the window fills', w[0].state === '' && w[0].cells === await realV() && w[0].cells.startsWith('0,0,'));
await page.click('#stopBtn'); await page.waitForTimeout(200);

/* 2. Instant: at the stop the panel shows the values of that moment; at the new run it starts again */
await page.setInputFiles('#fileInput', ['test/out/vs_loop.fprg']); await page.waitForTimeout(400);
await instant(); await showVars();
await page.click('#runBtn'); await page.waitForTimeout(900);
await page.click('#stopBtn'); await page.waitForTimeout(200);
const pi = (await panel()).i, ri = (await real()).i;
ok('Instant, Stop: the panel shows the value at the stop', pi === ri && +ri > 1000);
await page.click('#runBtn'); await page.waitForTimeout(60);
const p2 = await panel();
ok('new run: no value of the previous run in view', !('i' in p2) || +p2.i < +ri);
await page.click('#stopBtn'); await page.waitForTimeout(200);

/* 3. objects: the window of a variable follows its new object, the others close */
await page.setInputFiles('#fileInput', ['test/out/vs_obj.fprg']); await page.waitForTimeout(400);
await showVars();
await page.click('#runBtn'); await waitIn();
await page.evaluate(() => document.querySelector('#varsBody .ov-link.obj').click()); await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('.ovwin [data-src="next"]').click()); await page.waitForTimeout(300);
const before = await page.evaluate(() => [...document.querySelectorAll('.ovwin')].map((x) => ({ key: x.dataset.key, left: x.style.left, top: x.style.top })));
ok('two windows of objects open', before.length === 2);
await page.evaluate(() => { const x = document.querySelector('.ovwin'); x.style.left = '333px'; x.style.top = '77px'; });
await send(9);
const val = () => page.evaluate(() => { const r = [...document.querySelectorAll('.ovwin')][0]; return r ? [...r.querySelectorAll('tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim()).join('|') : ''; });
ok('end of the run: the window shows the last values', /val Intero 9\b/.test(await val()));
await page.click('#runBtn'); await waitIn();
const after = await page.evaluate(() => [...document.querySelectorAll('.ovwin')].map((x) => ({ key: x.dataset.key, left: x.style.left, top: x.style.top, title: x.querySelector('.fwin-title').textContent })));
ok('new run: the window of «a» shows its new object, in the same place', after.length === 1 && after[0].left === '333px' && after[0].top === '77px' && /^Node#\d+$/.test(after[0].title));
ok('new run: its values are the new ones', /val Intero 1\b/.test(await val()));
ok('new run: the window of the object reached from another object is closed', after.length === 1);
await send(4);
ok('then it follows the program', /val Intero 4\b/.test(await val()));
console.log('ERR', errs);
await browser.close();
