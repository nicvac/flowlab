// Default speeds of a program (<flowlab-options speed stage-speed>): the sliders take them when the file is opened
// (also an example of the app); moved by hand they stay but are not saved; set in Execution settings; saved only there
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const M = require('../src/model.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
fs.mkdirSync('test/out', { recursive: true });
const p = M.newProgram();
p.functions[0].body = [S('output', { expression: '"hi"' })];
p.speed = 'slow'; p.stageSpeed = 2;
fs.writeFileSync('test/out/ds_slow.fprg', M.serializeFprg(p));
const q = M.newProgram(); q.functions[0].body = [S('output', { expression: '"hi"' })];
fs.writeFileSync('test/out/ds_none.fprg', M.serializeFprg(q));
ok('file: <flowlab-options speed stage-speed>', /<flowlab-options speed="slow" stage-speed="2"\/>/.test(fs.readFileSync('test/out/ds_slow.fprg', 'utf8')));
ok('file without default speeds: no element', !/flowlab-options/.test(fs.readFileSync('test/out/ds_none.fprg', 'utf8')));

const browser = await chromium.launch();
const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
const sliders = () => page.evaluate(() => ({ algo: document.querySelector('#speedVal').textContent, st: FlowLab.state.speed, stage: localStorage.getItem('flowlab.stageSpeed') ?? Object.keys(localStorage).filter((k) => /stageSpeed/.test(k)).map((k) => localStorage.getItem(k))[0] }));
await page.setInputFiles('#fileInput', ['test/out/ds_slow.fprg']); await page.waitForTimeout(400);
let r = await sliders();
ok('opened: the program slider at Slow', r.algo === 'Lenta' && r.st === 3);
ok('opened: the stage speed at 2×', String(r.stage).replace(/"/g, '') === '5');
// by hand: Fast; the file saved keeps Slow
await page.evaluate(() => { const sp = document.querySelector('#speed'); sp.value = 2; sp.dispatchEvent(new Event('input')); });
r = await sliders();
ok('moved by hand: Fast', r.algo === 'Veloce');
const xml = await page.evaluate(() => ModelLib.serializeFprg(FlowLab.state.prog));
ok('the file saved keeps the default speeds (not the slider)', /speed="slow" stage-speed="2"/.test(xml));
// a program without default speeds: the sliders stay as the user left them
await page.setInputFiles('#fileInput', ['test/out/ds_none.fprg']); await page.waitForTimeout(400);
ok('a program without default speeds: the slider stays', (await sliders()).algo === 'Veloce');
// Execution settings: set Instant and 1×, then "none"
await page.click('#fileBtn'); await page.waitForTimeout(150);
await page.locator('.ctxmenu button', { hasText: 'Impostazioni di esecuzione' }).click(); await page.waitForTimeout(250);
const labels = await page.$$eval('.modal select', (ss) => ss.map((s) => s.closest('.field').querySelector('label').textContent));
ok('Execution settings: the two speeds', labels.join('|') === 'Velocità del programma|Velocità delle animazioni dello stage');
await page.selectOption('#f_pspeed', 'instant'); await page.selectOption('#f_pstagespeed', '1');
await page.click('.modal footer .btn.primary'); await page.waitForTimeout(250);
let x2 = await page.evaluate(() => ModelLib.serializeFprg(FlowLab.state.prog));
ok('properties saved: in the file', /<flowlab-options speed="instant" stage-speed="1"\/>/.test(x2));
ok('properties saved: the slider is not changed', (await sliders()).algo === 'Veloce');
await page.click('#fileBtn'); await page.waitForTimeout(150);
await page.locator('.ctxmenu button', { hasText: 'Impostazioni di esecuzione' }).click(); await page.waitForTimeout(250);
// "Use the current speeds"
await page.click('.modal fieldset.speeds .btn'); await page.waitForTimeout(100);
ok('"Use the current speeds": Fast in the menu', (await page.inputValue('#f_pspeed')) === 'fast');
await page.selectOption('#f_pspeed', ''); await page.selectOption('#f_pstagespeed', '');
await page.click('.modal footer .btn.primary'); await page.waitForTimeout(250);
x2 = await page.evaluate(() => ModelLib.serializeFprg(FlowLab.state.prog));
ok('"Not set": no element in the file', !/flowlab-options/.test(x2));
// an example of the app with a stage: Instant
await page.evaluate(() => { const sp = document.querySelector('#speed'); sp.value = 0; sp.dispatchEvent(new Event('input')); });
await page.click('#exBtn'); await page.waitForTimeout(300);
await page.locator('.ctxmenu.examples .exth', { hasText: 'Array' }).click(); await page.waitForTimeout(200);
await page.locator('.ctxmenu.exsub button', { hasText: 'Ordinamento a bolle' }).first().click(); await page.waitForTimeout(500);
await page.locator('.modal footer button').last().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(400);
r = await sliders();
ok('example with a stage: Instant, stage 1×', r.algo === 'Istantanea' && String(r.stage).replace(/"/g, '') === '3');
await page.click('#exBtn'); await page.waitForTimeout(200);
await page.locator('.ctxmenu.examples .exth', { hasText: 'Basi' }).click(); await page.waitForTimeout(200);
await page.locator('.ctxmenu.exsub button', { hasText: 'Tabellina' }).first().click(); await page.waitForTimeout(500);
await page.locator('.modal footer button').last().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(400);
ok('example without a stage: Medium', (await sliders()).algo === 'Media');
console.log('ERR', errs);
await browser.close();
