// Stage: the event assign (also an assignment that does not change the value) and the option watch, 'deep' (the changes
// as soon as they happen, also inside the functions called) or 'local' (what a function called does arrives when it
// returns, on the block of the call). A probe stage writes the events it receives
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const M = require('../src/model.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
// the program: Main writes x and v, Scambia exchanges two elements of its array parameter, Riscrivi writes a[0] again
const p = M.newProgram();
p.functions[0].body = [
  S('declare', { name: 'x', type: 'Integer' }), S('declare', { name: 'v', type: 'Integer', array: true, size: '3' }),
  S('assign', { variable: 'x', expression: '5' }), S('assign', { variable: 'x', expression: '5' }),
  S('assign', { variable: 'v[0]', expression: '1' }), S('assign', { variable: 'v[1]', expression: '2' }), S('assign', { variable: 'v[2]', expression: '3' }),
  S('assign', { variable: 'v[1]', expression: 'v[1]' }),
  S('call', { expression: 'Scambia(v, 0, 2)' }),
  S('call', { expression: 'Riscrivi(v)' }),
  S('output', { expression: 'v[0] & v[1] & v[2]' }),
];
const sc = M.makeFunction('Scambia', { params: [{ name: 'a', type: 'Integer', array: true }, { name: 'i', type: 'Integer' }, { name: 'j', type: 'Integer' }] });
sc.body = [S('declare', { name: 't', type: 'Integer' }), S('assign', { variable: 't', expression: 'a[i]' }), S('assign', { variable: 'a[i]', expression: 'a[j]' }), S('assign', { variable: 'a[j]', expression: 't' })];
const rw = M.makeFunction('Riscrivi', { params: [{ name: 'a', type: 'Integer', array: true }] });
rw.body = [S('assign', { variable: 'a[0]', expression: 'a[0]' })];
p.functions.push(sc, rw);
p.stages = { list: [{ file: 'probe.flstage', bind: { xd: 'Main.x', vd: 'Main.v', vl: 'Main.v', vm: 'Main.v', vn: 'Main.v' } }], active: 0, collapsed: false };
fs.mkdirSync('test/out', { recursive: true });
fs.writeFileSync('test/out/assign.fprg', M.serializeFprg(p));
fs.writeFileSync('test/out/probe.flstage', `export const bindings = {};
export default {
  name: 'Probe',
  slots: {
    xd: { type: 'Integer', label: 'x', assign: true },
    vd: { type: 'Integer[]', label: 'v deep', assign: true },
    vl: { type: 'Integer[]', label: 'v local', assign: true, watch: 'local' },
    vm: { type: 'Integer[]', label: 'v mixed', assign: true, watch: { set: 'deep', swap: 'local', assign: 'local' } },
    vn: { type: 'Integer[]', label: 'v without options' },
  },
  setup(stage) {}, reset(stage) {},
  async update(stage, events) {
    // the swap of the local slot takes a while: meanwhile the block lit is seen
    if (events.some((e) => e.slot === 'vl' && e.kind === 'swap')) await new Promise((r) => setTimeout(r, 800));
    stage.log(events.map((e) => e.slot + ':' + e.kind + (e.index != null ? '@' + JSON.stringify(e.index) : '') + (e.assigned ? '*' : '')).join(' ')); },
};
`);
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const log = []; page.on('console', (m) => { const t = m.text(); if (t.startsWith('[stage]')) log.push(t.slice(8)); });
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await page.waitForTimeout(400);
await page.setInputFiles('#fileInput', ['test/out/assign.fprg', 'test/out/probe.flstage']);
await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 15000 });
await page.evaluate(() => { const s = document.querySelector('#speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
await page.click('#runBtn');
// the block lit while the stage animates the swap that arrives when Scambia returns: the block of the call
const lit = await page.waitForFunction(() => FlowLab.run.stageHold && FlowLab.run.stageHold === FlowLab.state.prog.functions[0].body[8].id, null, { timeout: 10000 }).then(() => true, () => false);
ok('back from Scambia: the block of the call stays lit', lit);
await page.waitForFunction(() => /End of program/.test(document.querySelector('#conOut').innerText), null, { timeout: 20000 });
await page.waitForTimeout(300);
const got = log.filter((x) => x).join(' | ');
console.log(got);
const has = (s) => log.some((x) => x.split(' ').some((y) => [y, y.replace(/@[^*]*/, ''), y.replace(/\*$/, ''), y.replace(/@[^*]*/, '').replace(/\*$/, '')].includes(s)));
const line = (pred) => log.find(pred) || '';
ok('x ← 5 the first time: value, assigned', has('xd:value*'));
ok('x ← 5 again: assign', has('xd:assign'));
ok('v[0] ← 1: set in all the slots (assigned where asked)', line((x) => x.includes('vd:set@0*')).split(' ').sort().join(' ') === 'vd:set@0* vl:set@0* vm:set@0* vn:set@0');
ok('v[1] ← v[1]: assign @1 (deep and local in the Main), nothing without options', line((x) => x.includes('vd:assign@1')).split(' ').sort().join(' ') === 'vd:assign@1 vl:assign@1 vm:assign@1');
ok('Scambia, deep: two set inside the function', has('vd:set@0*') && has('vd:set@2*') && has('vn:set@2') && has('vm:set@2*'));
const inside = log.slice(log.findIndex((x) => x.includes('vd:assign@1')) + 1, log.findIndex((x) => x.includes('vl:swap')));
ok('Scambia, local: one swap when it returns, nothing inside', has('vl:swap*') && has('vm:swap') && inside.length === 2 && inside.every((x) => !x.includes('vl:')));
ok('Riscrivi (same value): deep assign @0 inside, local assign @0 on return', has('vd:assign@0') && has('vl:assign@0') && has('vm:assign@0') && !log.some((x) => /vn:assign/.test(x)));
ok('local events arrive after the function returned', log.findIndex((x) => x.includes('vl:swap')) > log.findIndex((x) => x.includes('vd:set@2')));
console.log('ERR', errs);
await browser.close();
