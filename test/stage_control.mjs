// Stage: the scene drives the program as the buttons Run, Step, Step over, Step out (stage.run/step/stepOver/stepOut),
// e.g. with a click in the scene. Not started: Run starts it, a step starts it step by step; paused: the command;
// running with Run: a step pauses it and takes the step, Run nothing; finished or stopped: as not started; after the animation in progress
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const M = require('../src/model.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
const p = M.newProgram();
p.functions[0].body = [
  S('declare', { name: 'x', type: 'Integer' }),
  S('assign', { variable: 'x', expression: '1' }),
  S('assign', { variable: 'x', expression: 'F(x)' }),
  S('assign', { variable: 'x', expression: '20' }),
  S('assign', { variable: 'x', expression: '30' }),
  S('output', { expression: '"after " & x' }),
];
const f = M.makeFunction('F', { type: 'Integer', variable: 'y', params: [{ name: 'a', type: 'Integer' }] });
f.body = [S('declare', { name: 'y', type: 'Integer' }), S('assign', { variable: 'y', expression: 'a + 5' }), S('assign', { variable: 'y', expression: 'y + 1' })];
p.functions.push(f);
p.stages = { list: [{ file: 'control.flstage', bind: { x: 'Main.x' } }], active: 0, collapsed: false };
fs.mkdirSync('test/out', { recursive: true });
fs.writeFileSync('test/out/control.fprg', M.serializeFprg(p));
fs.writeFileSync('test/out/control.flstage', `export default {
  name: 'Control',
  slots: { x: { type: 'Integer', label: 'x' } },
  setup(stage) {
    const cmds = { run: 'run', step: 'step', over: 'stepOver', out: 'stepOut' };
    Object.entries(cmds).forEach(([id, fn], i) => {
      const r = stage.el('rect', { id, x: 10 + i * 60, y: 10, width: 50, height: 40, fill: '#2b7a8c', cursor: 'pointer' });
      r.addEventListener('click', () => stage[fn]());
    });
  },
  reset(stage) {},
  async update(stage, events) {
    // automatic, while it runs with Run: at x = 20 a step (it pauses and takes the step)
    for (const e of events) if (e.kind === 'value' && e.value === 20 && window.__auto) stage.step();
    // Run while it runs with Run: nothing
    for (const e of events) if (e.kind === 'value' && e.value === 7 && window.__auto) stage.run();
    await stage.wait(0.3);
  },
};
`);
const browser = await chromium.launch();
const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
await page.setInputFiles('#fileInput', ['test/out/control.fprg', 'test/out/control.flstage']);
await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 15000 });
await page.waitForTimeout(300);
const fr = page.frameLocator('.stage-frame');
const ids = await page.evaluate(() => ({ main: FlowLab.state.prog.functions[0].body.map((b) => b.id), f: FlowLab.state.prog.functions[1].body.map((b) => b.id) }));
const settle = () => page.waitForFunction(() => FlowLab.run.state !== 'running' && !FlowLab.run.stageWait, null, { timeout: 15000 }).then(() => page.waitForTimeout(150));
const at = () => page.evaluate(() => ({ s: FlowLab.run.state, cur: FlowLab.run.curId, out: document.querySelector('#conOut').innerText }));
const click = async (id) => { await fr.locator('#' + id).click(); await page.waitForTimeout(120); await settle(); return at(); };

let r = await click('step');
ok('not started: a step starts it step by step (on the Start block)', r.s === 'paused' && /^start:/.test(r.cur));
const start = r.cur;
r = await click('step');
ok('paused: Step goes to the next block', r.s === 'paused' && r.cur !== start);
// go to the block x ← F(x)
for (let i = 0; i < 5 && r.cur !== ids.main[2]; i++) r = await click('step');
ok('on x ← F(x)', r.cur === ids.main[2]);
r = await click('over');
ok('Step over: does not enter F, stops on x ← 20', r.s === 'paused' && r.cur === ids.main[3]);
// stop and start again step by step, enter F, then Step out
await page.click('#stopBtn'); await page.waitForTimeout(200);
r = await click('step');
ok('stopped: a step starts it again step by step', r.s === 'paused' && /^start:/.test(r.cur));
for (let i = 0; i < 6 && r.cur !== ids.main[2]; i++) r = await click('step');
r = await click('step');
for (let i = 0; i < 3 && !ids.f.includes(r.cur); i++) r = await click('step');
ok('Step enters F', ids.f.includes(r.cur));
r = await click('out');
ok('Step out: back in Main', r.s === 'paused' && ids.main.includes(r.cur) && !ids.f.includes(r.cur));
r = await click('run');
ok('paused: Run (Continue) goes to the end', r.s === 'done' && /after 30/.test(r.out));
r = await click('run');
ok('finished: Run starts it again (a new execution to the end)', r.s === 'done' && /after 30/.test(r.out) && (await page.evaluate(() => FlowLab.run.steps)) > 5);
// running with Run: from update, a step pauses it and takes the step (x ← 30 run), Run while running does nothing
await fr.locator('body').evaluate(() => { window.__auto = true; });
await page.click('#runBtn');
await page.waitForFunction(() => FlowLab.run.state === 'paused', null, { timeout: 15000 }); await settle();
r = await at();
ok('running with Run: a step from the update pauses it and takes the step (on Output, after x ← 30; Run at x = 7 ignored)', r.s === 'paused' && r.cur === ids.main[5] && !/after/.test(r.out));
await page.click('#runBtn'); await settle();
ok('then Continue to the end', (await at()).s === 'done');
console.log('ERR', errs);
await browser.close();
