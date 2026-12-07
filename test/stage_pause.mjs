// Stage: the scene pauses the program (stage.pause), as the Pause button: the message in the console, Run goes on;
// step by step and with the program stopped it is ignored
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
  S('assign', { variable: 'x', expression: '1' }), S('assign', { variable: 'x', expression: '7' }),
  S('assign', { variable: 'x', expression: '8' }), S('output', { expression: '"after"' }),
];
p.stages = { list: [{ file: 'pauser.flstage', bind: { x: 'Main.x' } }], active: 0, collapsed: false };
fs.mkdirSync('test/out', { recursive: true });
fs.writeFileSync('test/out/pause.fprg', M.serializeFprg(p));
fs.writeFileSync('test/out/pauser.flstage', `export default {
  name: 'Pauser',
  slots: { x: { type: 'Integer', label: 'x' } },
  setup(stage) {}, reset(stage) { if (!window.__r) { window.__r = 1; stage.pause('never'); } },
  async update(stage, events) {
    for (const e of events) {
      if (e.kind === 'value' && e.value === 7) stage.pause({ it: 'guarda x: ' + e.value, en: 'look at x: ' + e.value });
      if (e.kind === 'value' && e.value === 8) stage.pause();
    }
    await stage.wait(0.4);
  },
};
`);
const browser = await chromium.launch();
for (const lang of ['en', 'it']) {
  const page = await browser.newPage({ locale: lang === 'it' ? 'it-IT' : 'en-US', viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem('flowlab.lang', l); }, lang); await page.reload(); await page.waitForTimeout(400);
  await page.setInputFiles('#fileInput', ['test/out/pause.fprg', 'test/out/pauser.flstage']);
  await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  const con = () => page.evaluate(() => document.querySelector('#conOut').innerText);
  await page.click('#runBtn');
  await page.waitForFunction(() => FlowLab.run.state === 'paused', null, { timeout: 15000 });
  // the animation in progress ends, then the program stays paused
  await page.waitForTimeout(900);
  const want = lang === 'it' ? 'La scena ha messo in pausa il programma: guarda x: 7' : 'The scene paused the program: look at x: 7';
  let r = await page.evaluate(() => ({ s: FlowLab.run.state, wait: !!FlowLab.run.stageWait, lit: FlowLab.run.curId, b: FlowLab.state.prog.functions[0].body.map((x) => x.id), err: document.querySelectorAll('#conOut .error').length }));
  let out = await con();
  ok(`${lang}: paused by the scene with its message`, r.s === 'paused' && out.includes(want) && !r.err);
  ok(`${lang}: a pause outside an execution is ignored`, !out.includes('never'));
  ok(`${lang}: the program waits (no "after")`, !/after/.test(out) && !r.wait);
  ok(`${lang}: the status bar says it`, await page.evaluate((w) => document.body.innerText.includes(w), want));
  // Run: goes on, then x ← 8 pauses again (without a message)
  await page.click('#runBtn');
  await page.waitForFunction(() => FlowLab.run.state === 'paused', null, { timeout: 15000 });
  await page.waitForTimeout(700);
  out = await con();
  const plain = lang === 'it' ? 'La scena ha messo in pausa il programma' : 'The scene paused the program';
  ok(`${lang}: second pause, without a message`, out.split(plain).length === 3 && !/after/.test(out));
  await page.click('#runBtn');
  await page.waitForFunction(() => FlowLab.run.state === 'done', null, { timeout: 15000 });
  ok(`${lang}: Run goes to the end`, /after/.test(await con()));
  // step by step: the pauses are ignored, the steps go on as usual
  await page.click('#stepBtn');
  for (let i = 0; i < 12; i++) { await page.waitForFunction(() => FlowLab.run.state !== 'running' && !FlowLab.run.stageWait, null, { timeout: 15000 }); if (await page.evaluate(() => FlowLab.run.state === 'done')) break; await page.click('#stepBtn'); }
  out = await con();
  ok(`${lang}: step by step the program ends, no pause message`, /after/.test(out) && !out.includes(plain));
  console.log(lang, 'ERR', errs);
  await page.close();
}
await browser.close();
