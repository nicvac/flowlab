// Stage: slots of kind 'call' follow a function or a method (also of a module): the events enter (with the arguments
// and the level of the call: 1 the outermost, 2 a recursive call in it…) and exit (with the value returned), before the
// changes of the variables; during an entrance the start block of the function stays lit
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const M = require('../src/model.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
// Main: r ← Fatt(3), d ← Doppio(r) (a function of a module), Output
const p = M.newProgram();
p.functions[0].body = [
  S('declare', { name: 'r, d', type: 'Integer' }),
  S('assign', { variable: 'r', expression: 'Fatt(3)' }),
  S('assign', { variable: 'd', expression: 'Doppio(r)' }),
  S('output', { expression: 'r & " " & d' }),
];
const fa = M.makeFunction('Fatt', { type: 'Integer', variable: 'f', params: [{ name: 'k', type: 'Integer' }] });
fa.body = [S('declare', { name: 'f', type: 'Integer' }), S('if', { expression: 'k <= 1', then: [S('assign', { variable: 'f', expression: '1' })], else: [S('assign', { variable: 'f', expression: 'k * Fatt(k - 1)' })] })];
const db = M.makeFunction('Doppio', { type: 'Integer', variable: 'y', params: [{ name: 'x', type: 'Integer' }] });
db.body = [S('declare', { name: 'y', type: 'Integer' }), S('assign', { variable: 'y', expression: 'x * 2' })];
db.module = { name: 'Lib', src: 'test' };
p.functions.push(fa, db);
p.stages = { list: [{ file: 'calls.flstage', bind: { fatt: 'Fatt', doppio: 'Doppio', r: 'Main.r' } }], active: 0, collapsed: false };
fs.mkdirSync('test/out', { recursive: true });
fs.writeFileSync('test/out/calls.fprg', M.serializeFprg(p));
fs.writeFileSync('test/out/calls.flstage', `export const bindings = {};
export default {
  name: 'Calls',
  slots: {
    fatt: { kind: 'call', label: 'The recursive function' },
    doppio: { kind: 'call', label: 'A function of a module', optional: true },
    r: { type: 'Integer', label: 'r', optional: true },
  },
  setup(stage) {}, reset(stage) {},
  async update(stage, events) {
    // the first entrance takes a while: meanwhile the block lit is seen
    if (events.some((e) => e.kind === 'enter' && e.depth === 1 && e.slot === 'fatt')) await new Promise((r) => setTimeout(r, 700));
    stage.log(events.map((e) => e.kind === 'enter' ? e.slot + ':enter(' + JSON.stringify(e.args) + ')@' + e.depth : e.kind === 'exit' ? e.slot + ':exit=' + e.result + '@' + e.depth : e.slot + ':' + e.kind).join(' '));
  },
};
`);
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const log = []; page.on('console', (m) => { const t = m.text(); if (t.startsWith('[stage]')) log.push(t.slice(8)); });
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await page.waitForTimeout(400);
await page.setInputFiles('#fileInput', ['test/out/calls.fprg', 'test/out/calls.flstage']);
await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 15000 });
// the bindings dialog offers the functions (also of the modules) for the slots of kind 'call'
await page.click('.stagewin button[title^="Bind"]'); await page.waitForTimeout(200);
const opts = await page.$$eval('#stage_b_fatt option', (o) => o.map((x) => x.textContent));
const lab = await page.innerText('.modal');
ok('dialog: the functions for a call slot: ' + opts.join(', '), opts.includes('Fatt') && opts.some((x) => /Doppio — Lib/.test(x)) && opts.includes('Main') && /a function/.test(lab));
await page.keyboard.press('Escape');
await page.evaluate(() => { const s = document.querySelector('#speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
await page.click('#runBtn');
const lit = await page.waitForFunction(() => FlowLab.run.stageHold && FlowLab.run.stageHold === 'start:' + FlowLab.state.prog.functions[1].id, null, { timeout: 10000 }).then(() => true, () => false);
ok('an entrance: the start block of the function stays lit', lit);
await page.waitForFunction(() => /End of program/.test(document.querySelector('#conOut').innerText), null, { timeout: 20000 });
await page.waitForTimeout(300);
const all = log.join(' | ');
console.log(all);
const seq = log.join(' ').split(' ').filter((x) => /^(fatt|doppio):/.test(x));
ok('the calls of Fatt in order, with the levels and the results', seq.filter((x) => x.startsWith('fatt')).join(' ') === 'fatt:enter({"k":3})@1 fatt:enter({"k":2})@2 fatt:enter({"k":1})@3 fatt:exit=1@3 fatt:exit=2@2 fatt:exit=6@1');
ok('a function of a module: enter and exit', seq.includes('doppio:enter({"x":6})@1') && seq.includes('doppio:exit=12@1'));
const ex = log.find((x) => x.includes('fatt:exit=6@1')) || '';
ok('exit before the change of the variable that receives the result: ' + ex, ex.indexOf('fatt:exit=6@1') >= 0 && (ex.indexOf('r:value') < 0 || ex.indexOf('fatt:exit=6@1') < ex.indexOf('r:value')));
console.log('ERR', errs);
await browser.close();
