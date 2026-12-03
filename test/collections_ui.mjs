// The Collections module (as java.util.Collections) and the ArrayList module (as java.util.ArrayList) used as in the
// handouts: importing Collections imports ArrayList too (when missing); the Output of a list writes [7, 5, 9]
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const browser = await chromium.launch(); const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
const wait = (ms) => page.waitForTimeout(ms);
// GitHub not reachable: the copy of the library included in FlowLab (the one of this version)
await page.route(/https:\/\/(api\.github\.com|raw\.githubusercontent\.com)\/.*/, (r) => r.abort());
await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await wait(300);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('flowlab.lang', 'en'); }); await page.reload(); await wait(400);
await page.evaluate(() => { FlowLab.state.dirty = false; FlowLab.loadText(ModelLib.serializeFprg(ModelLib.newProgram()), 'p.fprg'); });
async function importMod(name) {
  await page.keyboard.press('Control+i'); await wait(200);
  await page.waitForFunction(() => ![...document.querySelectorAll('.modsrc')].some((d) => /Loading/.test(d.innerText)), null, { timeout: 30000 });
  await page.evaluate(() => document.querySelectorAll('.modal details').forEach((d) => { d.open = true; })); await wait(100);
  const rows = await page.$$eval('.modsrc .modrow', (r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 60)));
  if (!rows.some((x) => x.includes(name))) console.log('rows:', rows.join(' | '));
  await page.locator('.modsrc .modrow', { hasText: name }).first().locator('button').click(); await wait(300);
  if (await page.isVisible('.modal')) await page.keyboard.press('Escape');
}
await importMod('Collections');
const cl = await page.evaluate(() => FlowLab.state.prog.classes.map((c) => c.name + ':' + (c.module ? c.module.name : '-')));
ok('import Collections: ' + cl.join(', '), cl.includes('Collections:Collections') && cl.includes('Comparator:Collections') && cl.includes('ArrayList:ArrayList'));
// the example of the handout
await page.evaluate(() => {
  const S = ModelLib.makeStmt, p = FlowLab.state.prog;
  ModelLib.mainFunc ? 0 : 0;
  p.functions[0].body = [
    S('declare', { name: 'voti', type: 'ArrayList<Integer>' }), S('declare', { name: 'massimo, minimo, pos', type: 'Integer' }),
    S('assign', { variable: 'voti', expression: 'new ArrayList<Integer>()' }),
    S('call', { expression: 'Collections.addAll(voti, 7, 5, 9, 6, 5)' }),
    S('output', { expression: '"Voti: " & voti' }),
    S('assign', { variable: 'massimo', expression: 'Collections.max(voti)' }), S('assign', { variable: 'minimo', expression: 'Collections.min(voti)' }),
    S('output', { expression: '"Massimo: " & massimo & " (occorrenze: " & Collections.frequency(voti, massimo) & ")"' }),
    S('output', { expression: '"Minimo: " & minimo & " (occorrenze: " & Collections.frequency(voti, minimo) & ")"' }),
    S('call', { expression: 'Collections.sort(voti)' }), S('output', { expression: '"Crescente: " & voti' }),
    S('call', { expression: 'Collections.sort(voti, Collections.reverseOrder())' }), S('output', { expression: '"Decrescente: " & voti' }),
    S('call', { expression: 'voti.add(1, 10)' }), S('assign', { variable: 'pos', expression: 'voti.lastIndexOf(5)' }), S('output', { expression: 'voti' }), S('output', { expression: 'pos' }),
  ];
  FlowLab.showFunc(0); FlowLab.render();
});
await page.evaluate(() => { const s = document.querySelector('#speed'); s.value = s.max; s.dispatchEvent(new Event('input')); });
await page.click('#runBtn');
await page.waitForFunction(() => /End of program/.test(document.querySelector('#conOut').innerText), null, { timeout: 30000 });
const out = (await page.innerText('#conOut')).split('\n').filter((x) => x && !/End of program/.test(x)).join('\n');
console.log(out);
ok('the output of the handout', out.includes('Voti: [7, 5, 9, 6, 5]\nMassimo: 9 (occorrenze: 1)\nMinimo: 5 (occorrenze: 2)\nCrescente: [5, 5, 6, 7, 9]\nDecrescente: [9, 7, 6, 5, 5]\n[9, 10, 7, 6, 5, 5]\n5'));
// the Java code uses java.util.Collections
await page.evaluate(() => { document.querySelector('#langSel').value = 'java'; document.querySelector('#langSel').dispatchEvent(new Event('change')); FlowLab.setTab('code'); }); await wait(300);
const code = await page.innerText('#codeOut');
ok('Java: java.util.Collections and ArrayList, no classes written', /Collections\.addAll\(voti, 7, 5, 9, 6, 5\)/.test(code) && /Collections\.sort\(voti, Collections\.reverseOrder\(\)\)/.test(code) && !/class Collections/.test(code) && !/class ArrayList/.test(code));
await page.evaluate(() => { document.querySelector('#langSel').value = 'python'; document.querySelector('#langSel').dispatchEvent(new Event('change')); }); await wait(300);
const py = await page.innerText('#codeOut');
ok('Python: list methods', /voti\.sort\(reverse=True\)/.test(py) && /voti\.extend\(\[7, 5, 9, 6, 5\]\)/.test(py));
// importing ArrayList again: updated, Collections stays; importing Collections again: no second ArrayList
await importMod('ArrayList'); await importMod('Collections');
const cl2 = await page.evaluate(() => FlowLab.state.prog.classes.map((c) => c.name));
ok('imported again: one ArrayList, one Collections: ' + cl2.join(', '), cl2.filter((x) => x === 'ArrayList').length === 1 && cl2.filter((x) => x === 'Collections').length === 1);
console.log('ERR', errs); await browser.close();
