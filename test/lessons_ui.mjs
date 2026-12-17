// The examples by theme (a theme opens its submenu) and the data structures of the lessons: the linked list, the queue,
// the stack and their final exercises (the structures imported as modules), each with its stage, in Italian and English:
// the stage of the structures pauses at each method (Continue in the stage goes on); they run to the end with the
// stage, the output is the one of the lessons, no error of the stage
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs'; import path from 'path';
const GSAP = process.env.GSAP_DIR || '/tmp/claude-0/-home-claude/a3dfa59b-97d5-5c46-98cc-6343d78b4caa/scratchpad/gsap/package';
const ok = (name, cond) => console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
const browser = await chromium.launch();
const WANT = {
  it: { linked_list: ['10 -> 20 -> 30 -> 40 -> NULL', 'indiceDi(40): 3', '20 -> 40 -> 50 -> 60 -> NULL', 'Posizione oltre la fine della lista'], queue: ['[TESTA] Anna → Bea → Carlo → [FINE]', 'dequeue(): Anna', 'Coda vuota'], stack: ['[CIMA] 30 → 20 → 10 → [FONDO]', 'pop(): 30', 'Pila vuota'],
    address_book: ['Zoe -> Alice -> Marco -> Bob -> Charlie -> NULL', 'Rimosso: Alice', 'Zoe -> Marco -> Charlie -> Diana -> Eva -> NULL'], hot_potato: ['Eliminato: Carlo', 'Vincitore: Dario', 'Vincitore: Marco', 'Vincitore: Solo'], brackets: ["✓ '{[()]}' → true", "✓ '{[(])}' → false", "✓ '' → true"] },
  en: { linked_list: ['10 -> 20 -> 30 -> 40 -> NULL', 'indexOf(40): 3', 'Position past the end of the list'], queue: ['[HEAD] Anna → Bea → Carlo → [END]', 'Empty queue'], stack: ['[TOP] 30 → 20 → 10 → [BOTTOM]', 'Empty stack'],
    address_book: ['Removed: Alice', 'Zoe -> Marco -> Charlie -> Diana -> Eva -> NULL'], hot_potato: ['Out: Carlo', 'Winner: Dario'], brackets: ["✓ '(]' → false", "✓ '((()))' → true"] },
};
for (const lang of ['it', 'en']) {
  const page = await browser.newPage({ locale: lang === 'it' ? 'it-IT' : 'en-US', viewport: { width: 1440, height: 900 } });
  if (fs.existsSync(GSAP)) await page.route('https://cdn.jsdelivr.net/npm/gsap@3.12.5/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(GSAP, new URL(r.request().url()).pathname.split('/gsap@3.12.5/')[1])) }));
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + process.cwd() + '/dist/FlowLab.html'); await page.waitForTimeout(300);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
  // the menu by theme
  await page.click('#exBtn'); await page.waitForTimeout(150);
  const themes = await page.$$eval('#pop .exth .ex-title', (x) => x.map((e) => e.textContent));
  ok(`${lang}: the themes`, themes.join('|') === (lang === 'it' ? 'Basi|Funzioni|Array|Oggetti|Strutture dati|File ed eccezioni' : 'Basics|Functions|Arrays|Objects|Data structures|Files and exceptions'));
  await page.locator('#pop .exth').nth(4).hover(); await page.waitForTimeout(400);
  const sub = await page.$$eval('#pop .exsub button .ex-title', (x) => x.map((e) => e.textContent.trim()));
  ok(`${lang}: hover on Data structures: its six examples`, sub.length === 6 && /^(Lista|Linked)/.test(sub[0]));
  await page.keyboard.press('ArrowLeft'); // (from the theme: nothing)
  await page.locator('#pop .exsub button').nth(2).click(); await page.waitForTimeout(400);
  ok(`${lang}: a click opens the example`, await page.evaluate((l) => FlowLab.state.prog.attrs.name === (l === 'it' ? 'Pila' : 'Stack'), lang));
  for (const id of Object.keys(WANT[lang])) {
    await page.evaluate((x) => FlowLab.loadExample(x), id);
    await page.waitForFunction(() => FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready, null, { timeout: 20000 }).catch(() => {});
    // the animations at 4×
    await page.evaluate(() => { const s = document.querySelector('.stage-speed'); if (s) { s.value = s.max; s.dispatchEvent(new Event('input')); } });
    await page.click('#runBtn');
    // the stage of the structures pauses at each method called by the program: its Continue button goes on
    let pauses = 0, button = true;
    for (let n = 0; n < 60; n++) {
      await page.waitForFunction(() => ['paused', 'done'].includes(FlowLab.run.state) && !FlowLab.run.stageWait, null, { timeout: 180000 }).catch(() => {});
      if (await page.evaluate(() => FlowLab.run.state !== 'paused')) break;
      pauses++;
      const b = page.frameLocator('.stage-frame').locator('[role=button]');
      if (await b.count()) await b.click(); else { button = false; await page.click('#runBtn'); }
      await page.waitForTimeout(100);
    }
    if (id === 'linked_list') ok(`${lang}/${id}: a pause at each method called by the Main (19), with the Continue button`, pauses === 19 && button);
    if (id === 'hot_potato' || id === 'brackets') ok(`${lang}/${id}: no pause (another stage)`, pauses === 0);
    const r = await page.evaluate(() => ({ out: document.querySelector('#conOut').innerText, note: (() => { const m = document.querySelector('.stage-msg'); return m && !m.hidden ? m.innerText : ''; })(), err: document.querySelectorAll('#conOut .error').length, ready: !!(FlowLab.stage && FlowLab.stage.info() && FlowLab.stage.info().ready), missing: FlowLab.stage && FlowLab.stage.info() ? Object.keys(FlowLab.stage.info().bindings).length : 0 }));
    const miss = WANT[lang][id].filter((w) => w && !r.out.includes(w));
    ok(`${lang}/${id}: the stage loaded and bound (${r.missing} slots), the output of the lesson, no error`, r.ready && r.missing >= 2 && !miss.length && !r.err && !r.note);
    if (miss.length || r.note) console.log('   missing', miss, 'note', r.note);
  }
  console.log(lang, 'ERR', errs);
  await page.close();
}
await browser.close();
