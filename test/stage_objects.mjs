// Stage: the objects of the classes of the program arrive as records with their attributes ({ $class, $id, name, speed }),
// also inside a list (a slot ArrayList<*> or ArrayList<Car>), and a slot of a class accepts its subclasses (as in Java)
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
global.ExprLib = require('../src/expr.js');
const M = global.ModelLib = require('../src/model.js');
const { MODULES } = require('../tools/modules.js');
const S = M.makeStmt;
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
// a program with ArrayList (as imported from the library), Vehicle and its subclass Car
const m = MODULES.find((x) => x.id === 'ArrayList'), p = m.make(), mc = M.mainClass(p);
for (const c of p.classes) if (c !== mc && !c.module) c.module = { name: m.id, src: `lib:${m.topic}/${m.id}` };
const veh = M.makeClass('Vehicle', { attributes: [M.makeAttribute({ name: 'name', type: 'String', visibility: 'protected' })], x: 600, y: 40 });
const car = M.makeClass('Car', { parent: 'Vehicle', attributes: [M.makeAttribute({ name: 'speed', type: 'Integer', visibility: 'public' })], x: 600, y: 240 });
p.classes.push(veh, car);
const ctor = M.makeFunction('Car', { cls: car.id, ctor: true, visibility: 'public', params: [{ name: 'n', type: 'String' }, { name: 's', type: 'Integer' }] });
ctor.body = [S('assign', { variable: 'name', expression: 'n' }), S('assign', { variable: 'speed', expression: 's' })];
p.functions.push(ctor);
p.functions[0].body = [
  S('declare', { name: 'cars', type: 'ArrayList<Car>' }), S('declare', { name: 'first', type: 'Vehicle' }),
  S('assign', { variable: 'cars', expression: 'new ArrayList<Car>()' }),
  S('call', { expression: 'cars.add(new Car("Panda", 90))' }), S('call', { expression: 'cars.add(new Car("Golf", 130))' }),
  S('assign', { variable: 'first', expression: 'cars.get(0)' }),
  S('call', { expression: 'cars.get(1).speed = 140' }),
];
// (an attribute changed through the list: speed of the second car)
p.functions[0].body[6] = S('assign', { variable: 'cars.get(1).speed', expression: '140' });
p.stages = { list: [{ file: 'objects.flstage', bind: { cars: 'CarsTest.Main.cars', any: 'CarsTest.Main.cars', first: 'CarsTest.Main.first' } }], active: 0, collapsed: false };
mc.name = 'CarsTest';
fs.mkdirSync('test/out', { recursive: true });
fs.writeFileSync('test/out/objects.fprg', M.serializeFprg(p));
fs.writeFileSync('test/out/objects.flstage', `export default {
  name: 'Objects',
  slots: {
    cars: { type: 'ArrayList<Car>', label: 'The cars' },
    any: { type: 'ArrayList<*>', label: 'A list of anything' },
    first: { type: 'Vehicle', label: 'A vehicle (also a Car)' },
  },
  setup() {}, reset() {},
  async update(stage, events) { stage.log(JSON.stringify(events.map((e) => ({ slot: e.slot, kind: e.kind, index: e.index, value: e.kind === 'appear' ? undefined : e.value })))); },
};
`);
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const log = []; page.on('console', (x) => { const t = x.text(); if (t.startsWith('[stage]')) log.push(JSON.parse(t.slice(8))); });
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await page.waitForTimeout(400);
await page.setInputFiles('#fileInput', ['test/out/objects.fprg', 'test/out/objects.flstage']);
await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 15000 });
const missing = await page.evaluate(() => FlowLab.stage.info().missing || []);
ok('the slots ArrayList<*> and Vehicle (a Car) accept the variables: missing ' + JSON.stringify(missing), !missing.length);
await page.evaluate(() => { const s = document.querySelector('#speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
await page.click('#runBtn');
await page.waitForFunction(() => /End of program|Error/.test(document.querySelector('#conOut').innerText), null, { timeout: 20000 }).catch(() => {});
console.log((await page.innerText('#conOut')).slice(0, 300));
await page.waitForTimeout(300);
const ev = log.flat();
console.log(JSON.stringify(ev));
const ins = ev.find((e) => e.slot === 'cars' && e.kind === 'insert' && e.index === 1);
ok('a car added: a record with class, number and attributes (also inherited): ' + JSON.stringify(ins && ins.value), ins && ins.value.$class === 'Car' && ins.value.name === 'Golf' && ins.value.speed === 130 && typeof ins.value.$id === 'number');
ok('the same in the slot ArrayList<*>', ev.some((e) => e.slot === 'any' && e.kind === 'insert' && e.value && e.value.name === 'Golf'));
const set = ev.find((e) => e.slot === 'cars' && e.kind === 'set');
ok('an attribute changed through the list: set at its position with the new record', set && set.index === 1 && set.value.speed === 140);
const first = ev.find((e) => e.slot === 'first' && e.kind === 'value');
ok('the slot Vehicle: the record of the Car', first && first.value.$class === 'Car' && first.value.name === 'Panda');
console.log('ERR', errs); await browser.close();
