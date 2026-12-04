// Stage: the scene stops the program (stage.fail): the message in red in the console, the block that made the animation
// marked as the error, the console input closed; texts in the language of FlowLab; ignored when the program is not running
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
  S('assign', { variable: 'x', expression: '1' }), S('assign', { variable: 'x', expression: '2' }),
  S('assign', { variable: 'x', expression: '7' }), S('output', { expression: '"after"' }),
];
p.stages = { list: [{ file: 'stopper.flstage', bind: { x: 'Main.x' } }], active: 0, collapsed: false };
fs.mkdirSync('test/out', { recursive: true });
fs.writeFileSync('test/out/fail.fprg', M.serializeFprg(p));
fs.writeFileSync('test/out/stopper.flstage', `export default {
  name: 'Stopper',
  slots: { x: { type: 'Integer', label: 'x' } },
  setup(stage) {}, reset(stage) { if (!window.__r) { window.__r = 1; stage.fail('not running'); } },
  async update(stage, events) {
    for (const e of events) if (e.kind === 'value' && e.value > 5) stage.fail({ it: 'x troppo grande: ' + e.value, en: 'x too big: ' + e.value });
    await stage.wait(0.3);
  },
};
`);
const browser = await chromium.launch();
for (const lang of ['en', 'it']) {
  const page = await browser.newPage({ locale: lang === 'it' ? 'it-IT' : 'en-US', viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem('flowlab.lang', l); }, lang); await page.reload(); await page.waitForTimeout(400);
  await page.setInputFiles('#fileInput', ['test/out/fail.fprg', 'test/out/stopper.flstage']);
  await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 15000 });
  await page.waitForTimeout(300);
  ok(`${lang}: fail outside an execution is ignored`, !(await page.evaluate(() => document.querySelector('#conOut .error'))));
  await page.click('#runBtn');
  await page.waitForFunction(() => FlowLab.run.state === 'done', null, { timeout: 15000 });
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const e = [...document.querySelectorAll('#conOut .error')].map((x) => ({ t: x.innerText, c: getComputedStyle(x).color }));
    const blk = FlowLab.state.prog.functions[0].body[3].id;
    return { e, out: document.querySelector('#conOut').innerText, errId: FlowLab.run.errId, blk, marked: !!document.querySelector(`.shape.err[data-id="${blk}"]`) };
  });
  const want = lang === 'it' ? 'x troppo grande: 7' : 'x too big: 7';
  ok(`${lang}: the message in the console`, r.e.length === 1 && r.e[0].t.includes(want));
  ok(`${lang}: in red`, r.e.length && /rgb\((1[5-9]\d|2\d\d), \d{1,2}, \d{1,2}\)|rgb\(2\d\d, \d{2,3}, \d{2,3}\)/.test(r.e[0].c) && (() => { const [R, G] = r.e[0].c.match(/\d+/g).map(Number); return R > G + 60; })());
  ok(`${lang}: the program stopped (no "after", no end)`, !/after/.test(r.out) && !/End of program|Fine del programma/.test(r.out));
  ok(`${lang}: the block x ← 7 marked as the error`, r.errId === r.blk && r.marked);
  ok(`${lang}: console input closed`, await page.evaluate(() => document.querySelector('#conInput').disabled));
  // a new run starts clean
  await page.click('#runBtn');
  await page.waitForFunction(() => FlowLab.run.state === 'done', null, { timeout: 15000 });
  ok(`${lang}: a new run stops again`, await page.evaluate(() => document.querySelectorAll('#conOut .error').length === 1));
  console.log(lang, r.e.map((x) => x.t + ' ' + x.c), 'ERR', errs);
  await page.close();
}
await browser.close();
