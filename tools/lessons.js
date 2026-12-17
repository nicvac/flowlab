// Writes the examples of the data structures (examples/it and examples/en): the linked list, the queue and the stack of
// the lessons Lezione_List02_Java, Lezione_Coda01_java and Lezione_Pila01_java (github.com/nicvac-teach), with their
// stages, and the final exercises of the lessons (address book, hot potato, brackets) that import the structures as modules.
// The code is the one of the lessons; a flowchart has no early return, so a method that returns from inside a loop
// uses a flag (found, removed…) and leaves the loop at its next check.
// Usage: node tools/lessons.js
const fs = require('fs'), path = require('path');
global.ExprLib = require('../src/expr.js');
const M = global.ModelLib = require('../src/model.js');
const S = M.makeStmt;

const X = {
  decl: (name, type, size) => S('declare', { name, type, array: size != null, size: size != null ? String(size) : '' }),
  set: (variable, expression) => S('assign', { variable, expression }),
  out: (expression, newline = true) => S('output', { expression, newline }),
  call: (expression) => S('call', { expression }),
  if: (expression, then, els) => S('if', { expression, then: then || [], else: els || [] }),
  while: (expression, body) => S('while', { expression, body }),
  for: (variable, start, end, body) => S('for', { variable, start, end, direction: 'inc', step: '1', body }),
  note: (text) => S('comment', { text }),
  throw: (expression) => S('throw', { expression }),
  try: (body, catches) => S('try', { body, catches: catches.map(([type, variable, b]) => M.makeCatch({ type, variable, body: b })), hasFinally: false, finally: [] }),
};
const STAMP = Buffer.from('flowlab;lessons;2026-12-17 08:00:00 AM;1').toString('base64');
const RAW = 'https://raw.githubusercontent.com/nicvac/flowlab/main/examples/';

/* a program with classes: classes { Name: { tparams, attrs: [[name, type, vis]], x, y } }, methods, Main */
function program({ name, about, mainClass, classes, methods, main, mainXY }) {
  const p = M.newProgram();
  Object.assign(p.attrs, { name, about, authors: 'FlowLab', created: STAMP, edited: STAMP });
  p.functions[0].body = main;
  const mc = M.wrapInClass(p);
  mc.name = mainClass; Object.assign(mc, mainXY || { x: 520, y: 40 });
  for (const [cn, c] of Object.entries(classes)) {
    p.classes.push(M.makeClass(cn, { tparams: c.tparams || [], x: c.x, y: c.y, attributes: (c.attrs || []).map(([n, t, vis]) => M.makeAttribute({ name: n, type: t, visibility: vis || 'private' })) }));
  }
  for (const m of methods) {
    const c = p.classes.find((k) => k.name === m.cls);
    const f = M.makeFunction(m.ctor ? c.name : m.name, { params: (m.params || []).map(([n, t, a]) => ({ name: n, type: t, array: !!a })), body: m.body || [], cls: c.id, visibility: m.vis || 'public', static: !!m.static, ctor: !!m.ctor });
    if (m.ret) M.setRets(f, [{ name: m.ret[0], type: m.ret[1] }]);
    p.functions.push(f);
  }
  return p;
}
/* the classes of a lesson (not its main class) copied into another program as a module (as Import a module does) */
function withModule(p, lesson, modName, src, xy) {
  const mc = M.mainClass(lesson);
  for (const c0 of lesson.classes.filter((c) => c !== mc)) {
    const c = M.makeClass(c0.name, { tparams: (c0.tparams || []).slice(), attributes: c0.attributes.map((a) => ({ ...a })), module: { name: modName, src }, x: c0.x + (xy ? xy.x : 0), y: c0.y + (xy ? xy.y : 0) });
    p.classes.push(c);
    for (const f of lesson.functions.filter((g) => g.cls === c0.id)) { const nf = JSON.parse(JSON.stringify(f)); nf.id = M.newId(); nf.cls = c.id; nf.body.forEach((x) => M.reId(x)); p.functions.push(nf); }
  }
  return p;
}
const stages = (file, bind) => ({ list: [{ file, bind }], active: 0, collapsed: false });

/* ---------------------------------------- the words of the two languages ---------------------------------------- */
const W = {
  it: {
    Nodo: 'Nodo', dato: 'dato', d: 'd', Lista: 'Lista', head: 'head', nuovoNodo: 'nuovoNodo', corrente: 'corrente', precedente: 'precedente', posizione: 'posizione', trovato: 'trovato', cancellato: 'cancellato', vuota: 'vuota', count: 'count', indice: 'indice', altraLista: 'altraLista', s: 's',
    isEmpty: 'isEmpty', aggiungiInTesta: 'aggiungiInTesta', aggiungiInCoda: 'aggiungiInCoda', aggiungiInPosizione: 'aggiungiInPosizione', leggiTesta: 'leggiTesta', leggiCoda: 'leggiCoda', leggiInPosizione: 'leggiInPosizione', size: 'size', contiene: 'contiene', indiceDi: 'indiceDi', cancella: 'cancella', cancellaInPosizione: 'cancellaInPosizione', concatena: 'concatena', toString: 'toString',
    Coda: 'Coda', tail: 'tail', enqueue: 'enqueue', dequeue: 'dequeue', peek: 'peek', contatore: 'contatore',
    Pila: 'Pila', top: 'top', push: 'push', pop: 'pop',
    mainLista: 'LezioneLista', mainCoda: 'LezioneCoda', mainPila: 'LezionePila',
    l: 'lista', altra: 'altra', c: 'coda', p: 'pila',
    // the messages of the lessons
    negPos: 'Posizione negativa', past: 'Posizione oltre la fine della lista', notValid: 'Posizione non valida', emptyList: 'Lista vuota', emptyQueue: 'Coda vuota', emptyStack: 'Pila vuota',
    // the names of the lessons and of the exercises
    nameLista: 'Lista', nameCoda: 'Coda', namePila: 'Pila',
    aboutLista: 'La lista concatenata della lezione «Costruiamo una Lista Concatenata» (github.com/nicvac-teach/Lezione_List02_Java): Nodo<T> e Lista<T> con head, tutti i metodi della lezione e i loro costi. Il Main li prova uno alla volta; lo stage mostra nodi e puntatori e spiega il metodo in corso. Il codice è quello della lezione: dove un metodo esce con return dentro un ciclo, il diagramma usa una variabile (trovato, cancellato) che ferma il ciclo.',
    aboutCoda: 'La coda (FIFO) della lezione «Costruiamo una Coda» (github.com/nicvac-teach/Lezione_Coda01_java): una lista concatenata con head (da dove si esce) e tail (dove si entra). Il Main prova tutti i metodi; lo stage mostra nodi e puntatori e spiega il metodo in corso.',
    aboutPila: 'La pila (LIFO) della lezione «Costruiamo una Pila» (github.com/nicvac-teach/Lezione_Pila01_java): una lista concatenata con top, la cima, da dove si entra e si esce. Il Main prova tutti i metodi; lo stage mostra nodi e puntatori e spiega il metodo in corso.',
    // exercises
    nameRubrica: 'Rubrica', mainRubrica: 'Rubrica', rubrica: 'rubrica', altriContatti: 'altriContatti', cercato: 'cercato', posTrovata: 'posizione', rimosso: 'rimosso',
    aboutRubrica: 'Esercizio finale della lezione sulla lista concatenata: una rubrica di contatti in una Lista<String>, importata come modulo dall\'esempio della lista. Inserimenti, ricerche, cancellazioni e concatenazione; lo stage mostra la lista.',
    nameCodaEx: 'Patata bollente', mainCodaEx: 'TestCoda', patata: 'patataBollente', giocatori: 'giocatori', k: 'k', giocatore: 'giocatore', eliminato: 'eliminato', vincitore: 'vincitore', gruppo: 'gruppo', coda: 'coda', i: 'i',
    aboutPatata: 'Esercizio finale della lezione sulla coda: il gioco della patata bollente. I giocatori sono in una Coda<String>, importata come modulo dall\'esempio della coda: passare la patata è dequeue + enqueue, al k-esimo passaggio chi ha la patata esce (solo dequeue). Lo stage mostra il cerchio dei giocatori.',
    namePilaEx: 'Controllo delle parentesi', mainPilaEx: 'TestPila', bil: 'parentesiBilanciate', espressione: 'espressione', ok: 'ok', ch: 'carattere', aperta: 'aperta', chiusa: 'chiusa', corr: 'corrispondono', test: 'test', atteso: 'atteso', esito: 'esito', risultato: 'risultato', pila: 'pila', sì: 'corrisponde',
    aboutParentesi: 'Esercizio finale della lezione sulla pila: verifica se le parentesi tonde, quadre e graffe di un\'espressione sono bilanciate con una Pila<String>, importata come modulo dall\'esempio della pila. Ogni parentesi aperta va nella pila; ogni chiusa toglie la cima, che deve corrispondere. Lo stage mostra l\'espressione e la pila.',
  },
  en: {
    Nodo: 'Node', dato: 'data', d: 'd', Lista: 'List', head: 'head', nuovoNodo: 'newNode', corrente: 'current', precedente: 'previous', posizione: 'position', trovato: 'found', cancellato: 'removed', vuota: 'empty', count: 'count', indice: 'index', altraLista: 'otherList', s: 's',
    isEmpty: 'isEmpty', aggiungiInTesta: 'addFirst', aggiungiInCoda: 'addLast', aggiungiInPosizione: 'addAt', leggiTesta: 'getFirst', leggiCoda: 'getLast', leggiInPosizione: 'get', size: 'size', contiene: 'contains', indiceDi: 'indexOf', cancella: 'remove', cancellaInPosizione: 'removeAt', concatena: 'concat', toString: 'toString',
    Coda: 'Queue', tail: 'tail', enqueue: 'enqueue', dequeue: 'dequeue', peek: 'peek', contatore: 'counter',
    Pila: 'Stack', top: 'top', push: 'push', pop: 'pop',
    mainLista: 'ListLesson', mainCoda: 'QueueLesson', mainPila: 'StackLesson',
    l: 'list', altra: 'other', c: 'queue', p: 'stack',
    negPos: 'Negative position', past: 'Position past the end of the list', notValid: 'Invalid position', emptyList: 'Empty list', emptyQueue: 'Empty queue', emptyStack: 'Empty stack',
    nameLista: 'List', nameCoda: 'Queue', namePila: 'Stack',
    aboutLista: 'The linked list of the lesson «Let\'s build a linked list» (github.com/nicvac-teach/Lezione_List02_Java, in Italian): Node<T> and List<T> with head, all the methods of the lesson and their costs. The Main tries them one at a time; the stage shows nodes and pointers and explains the method running. The code is the one of the lesson: where a method returns from inside a loop, the flowchart uses a variable (found, removed) that stops the loop.',
    aboutCoda: 'The queue (FIFO) of the lesson «Let\'s build a queue» (github.com/nicvac-teach/Lezione_Coda01_java, in Italian): a linked list with head (where the items leave) and tail (where they enter). The Main tries all the methods; the stage shows nodes and pointers and explains the method running.',
    aboutPila: 'The stack (LIFO) of the lesson «Let\'s build a stack» (github.com/nicvac-teach/Lezione_Pila01_java, in Italian): a linked list with top, where the items enter and leave. The Main tries all the methods; the stage shows nodes and pointers and explains the method running.',
    nameRubrica: 'Address book', mainRubrica: 'AddressBook', rubrica: 'book', altriContatti: 'otherContacts', cercato: 'wanted', posTrovata: 'position', rimosso: 'removedName',
    aboutRubrica: 'Final exercise of the lesson on the linked list: an address book in a List<String>, imported as a module from the example of the list. Insertions, searches, removals and concatenation; the stage shows the list.',
    nameCodaEx: 'Hot potato', mainCodaEx: 'QueueTest', patata: 'hotPotato', giocatori: 'players', k: 'k', giocatore: 'player', eliminato: 'out', vincitore: 'winner', gruppo: 'group', coda: 'queue', i: 'i',
    aboutPatata: 'Final exercise of the lesson on the queue: the hot potato game. The players are in a Queue<String>, imported as a module from the example of the queue: passing the potato is dequeue + enqueue, at the k-th pass who holds the potato is out (dequeue only). The stage shows the circle of the players.',
    namePilaEx: 'Brackets check', mainPilaEx: 'StackTest', bil: 'balanced', espressione: 'expression', ok: 'ok', ch: 'character', aperta: 'opening', chiusa: 'closing', corr: 'match', test: 'tests', atteso: 'expected', esito: 'mark', risultato: 'result', pila: 'stack', sì: 'matches',
    aboutParentesi: 'Final exercise of the lesson on the stack: checks whether the round, square and curly brackets of an expression are balanced with a Stack<String>, imported as a module from the example of the stack. Each opening bracket goes on the stack; each closing one takes the top away, and they must match. The stage shows the expression and the stack.',
  },
};

/* ---------------------------------------- the lessons ---------------------------------------- */
function nodeClass(w, y) { return { tparams: ['T'], x: 40, y: y || 40, attrs: [[w.dato, 'T', 'public'], ['next', `${w.Nodo}<T>`, 'public']] }; }
const nodeCtor = (w) => ({ cls: w.Nodo, ctor: true, params: [[w.d, 'T']], body: [X.set(w.dato, w.d), X.set('next', 'null')] });
const walkToLast = (w) => [X.set(w.corrente, w.head), X.while(`${w.corrente}.next != null`, [X.set(w.corrente, `${w.corrente}.next`)])];
const toStringM = (w, cls, first, start, sep, end) => ({ cls, name: 'toString', ret: [w.s, 'String'], body: [
  X.decl(w.s, 'String'), X.decl(w.corrente, `${w.Nodo}<T>`), X.set(w.s, `"${start}"`), X.set(w.corrente, first),
  X.while(`${w.corrente} != null`, [X.set(w.s, `${w.s} & ${w.corrente}.${w.dato} & "${sep}"`), X.set(w.corrente, `${w.corrente}.next`)]),
  X.set(w.s, `${w.s} & "${end}"`)] });
const sizeM = (w, cls, first, cnt) => ({ cls, name: w.size, ret: [cnt, 'Integer'], body: [
  X.decl(cnt, 'Integer'), X.decl(w.corrente, `${w.Nodo}<T>`), X.set(cnt, '0'), X.set(w.corrente, first),
  X.while(`${w.corrente} != null`, [X.set(cnt, `${cnt} + 1`), X.set(w.corrente, `${w.corrente}.next`)])] });

function lista(w, lang) {
  const N = `${w.Nodo}<T>`, L = w.l, A = w.altra;
  const cl = w.Lista, it = lang === 'it';
  return program({
    name: w.nameLista, about: w.aboutLista, mainClass: w.mainLista, mainXY: { x: 600, y: 40 },
    classes: { [w.Nodo]: nodeClass(w, 40), [cl]: { tparams: ['T'], x: 40, y: 250, attrs: [[w.head, N]] } },
    methods: [
      nodeCtor(w),
      { cls: cl, ctor: true, body: [X.set(w.head, 'null')] },
      { cls: cl, name: w.isEmpty, ret: [w.vuota, 'Boolean'], body: [X.decl(w.vuota, 'Boolean'), X.set(w.vuota, `${w.head} = null`)] },
      { cls: cl, name: w.aggiungiInTesta, params: [[w.dato, 'T']], body: [
        X.decl(w.nuovoNodo, N), X.set(w.nuovoNodo, `new ${w.Nodo}<T>(${w.dato})`), X.set(`${w.nuovoNodo}.next`, w.head), X.set(w.head, w.nuovoNodo)] },
      { cls: cl, name: w.aggiungiInCoda, params: [[w.dato, 'T']], body: [
        X.decl(w.nuovoNodo, N), X.decl(w.corrente, N), X.set(w.nuovoNodo, `new ${w.Nodo}<T>(${w.dato})`),
        X.if(`${w.head} = null`, [X.set(w.head, w.nuovoNodo)], [...walkToLast(w), X.set(`${w.corrente}.next`, w.nuovoNodo)])] },
      { cls: cl, name: w.aggiungiInPosizione, params: [[w.dato, 'T'], [w.posizione, 'Integer']], body: [
        X.decl(w.nuovoNodo, N), X.decl(w.corrente, N), X.decl('i', 'Integer'),
        X.if(`${w.posizione} < 0`, [X.throw(`new IndexOutOfRange("${w.negPos}")`)]),
        X.if(`${w.posizione} = 0`, [X.call(`${w.aggiungiInTesta}(${w.dato})`)], [
          X.set(w.corrente, w.head), X.set('i', '0'),
          X.while(`${w.corrente} != null and i < ${w.posizione} - 1`, [X.set(w.corrente, `${w.corrente}.next`), X.set('i', 'i + 1')]),
          X.if(`${w.corrente} = null`, [X.throw(`new IndexOutOfRange("${w.past}")`)]),
          X.set(w.nuovoNodo, `new ${w.Nodo}<T>(${w.dato})`), X.set(`${w.nuovoNodo}.next`, `${w.corrente}.next`), X.set(`${w.corrente}.next`, w.nuovoNodo)])] },
      { cls: cl, name: w.leggiTesta, ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.if(`${w.head} = null`, [X.throw(`new NoSuchElement("${w.emptyList}")`)]), X.set(w.dato, `${w.head}.${w.dato}`)] },
      { cls: cl, name: w.leggiCoda, ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.decl(w.corrente, N), X.if(`${w.head} = null`, [X.throw(`new NoSuchElement("${w.emptyList}")`)]),
        ...walkToLast(w), X.set(w.dato, `${w.corrente}.${w.dato}`)] },
      { cls: cl, name: w.leggiInPosizione, params: [[w.posizione, 'Integer']], ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.decl(w.corrente, N), X.decl('i', 'Integer'),
        X.if(`${w.posizione} < 0`, [X.throw(`new IndexOutOfRange("${w.negPos}")`)]),
        X.set(w.corrente, w.head), X.set('i', '0'),
        X.while(`${w.corrente} != null and i < ${w.posizione}`, [X.set(w.corrente, `${w.corrente}.next`), X.set('i', 'i + 1')]),
        X.if(`${w.corrente} = null`, [X.throw(`new IndexOutOfRange("${w.past}")`)]),
        X.set(w.dato, `${w.corrente}.${w.dato}`)] },
      sizeM(w, cl, w.head, w.count),
      { cls: cl, name: w.contiene, params: [[w.dato, 'T']], ret: [w.trovato, 'Boolean'], body: [
        X.decl(w.trovato, 'Boolean'), X.decl(w.corrente, N), X.set(w.trovato, 'false'), X.set(w.corrente, w.head),
        X.while(`${w.corrente} != null and not ${w.trovato}`, [
          X.if(`${w.corrente}.${w.dato} = ${w.dato}`, [X.set(w.trovato, 'true')], [X.set(w.corrente, `${w.corrente}.next`)])])] },
      { cls: cl, name: w.indiceDi, params: [[w.dato, 'T']], ret: [w.indice, 'Integer'], body: [
        X.decl(w.indice, 'Integer'), X.decl(w.trovato, 'Boolean'), X.decl(w.corrente, N),
        X.set(w.corrente, w.head), X.set(w.indice, '0'), X.set(w.trovato, 'false'),
        X.while(`${w.corrente} != null and not ${w.trovato}`, [
          X.if(`${w.corrente}.${w.dato} = ${w.dato}`, [X.set(w.trovato, 'true')], [X.set(w.corrente, `${w.corrente}.next`), X.set(w.indice, `${w.indice} + 1`)])]),
        X.if(`not ${w.trovato}`, [X.set(w.indice, '-1')])] },
      { cls: cl, name: w.cancella, params: [[w.dato, 'T']], ret: [w.cancellato, 'Boolean'], body: [
        X.decl(w.cancellato, 'Boolean'), X.decl(w.precedente, N), X.decl(w.corrente, N), X.set(w.cancellato, 'false'),
        X.if(`${w.head} != null`, [
          X.if(`${w.head}.${w.dato} = ${w.dato}`, [X.set(w.head, `${w.head}.next`), X.set(w.cancellato, 'true')], [
            X.set(w.precedente, w.head), X.set(w.corrente, `${w.head}.next`),
            X.while(`${w.corrente} != null and not ${w.cancellato}`, [
              X.if(`${w.corrente}.${w.dato} = ${w.dato}`, [X.set(`${w.precedente}.next`, `${w.corrente}.next`), X.set(w.cancellato, 'true')],
                [X.set(w.precedente, w.corrente), X.set(w.corrente, `${w.corrente}.next`)])])])])] },
      { cls: cl, name: w.cancellaInPosizione, params: [[w.posizione, 'Integer']], ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.decl(w.precedente, N), X.decl(w.corrente, N), X.decl('i', 'Integer'), X.decl(w.trovato, 'Boolean'),
        X.if(`${w.posizione} < 0 or ${w.head} = null`, [X.throw(`new IndexOutOfRange("${w.notValid}")`)]),
        X.if(`${w.posizione} = 0`, [X.set(w.dato, `${w.head}.${w.dato}`), X.set(w.head, `${w.head}.next`)], [
          X.set(w.precedente, w.head), X.set(w.corrente, `${w.head}.next`), X.set('i', '1'), X.set(w.trovato, 'false'),
          X.while(`${w.corrente} != null and not ${w.trovato}`, [
            X.if(`i = ${w.posizione}`, [X.set(w.dato, `${w.corrente}.${w.dato}`), X.set(`${w.precedente}.next`, `${w.corrente}.next`), X.set(w.trovato, 'true')],
              [X.set(w.precedente, w.corrente), X.set(w.corrente, `${w.corrente}.next`), X.set('i', 'i + 1')])]),
          X.if(`not ${w.trovato}`, [X.throw(`new IndexOutOfRange("${w.past}")`)])])] },
      { cls: cl, name: w.concatena, params: [[w.altraLista, `${cl}<T>`]], body: [
        X.decl(w.corrente, N),
        X.if(`${w.altraLista} != null and ${w.altraLista}.${w.head} != null`, [
          X.if(`${w.head} = null`, [X.set(w.head, `${w.altraLista}.${w.head}`)], [...walkToLast(w), X.set(`${w.corrente}.next`, `${w.altraLista}.${w.head}`)])])] },
      toStringM(w, cl, w.head, '', ' -> ', 'NULL'),
    ],
    main: [
      X.note(it ? 'Prova dei metodi della lista, uno alla volta (guarda lo stage)' : 'Test of the methods of the list, one at a time (look at the stage)'),
      X.decl(L, `${cl}<Integer>`), X.decl(A, `${cl}<Integer>`),
      X.set(L, `new ${cl}<Integer>()`),
      X.out(`"${w.isEmpty}(): " & ${L}.${w.isEmpty}()`),
      X.call(`${L}.${w.aggiungiInTesta}(20)`), X.call(`${L}.${w.aggiungiInTesta}(10)`), X.out(L),
      X.call(`${L}.${w.aggiungiInCoda}(40)`), X.out(L),
      X.call(`${L}.${w.aggiungiInPosizione}(30, 2)`), X.out(L),
      X.out(`"${w.leggiTesta}(): " & ${L}.${w.leggiTesta}()`),
      X.out(`"${w.leggiCoda}(): " & ${L}.${w.leggiCoda}()`),
      X.out(`"${w.leggiInPosizione}(1): " & ${L}.${w.leggiInPosizione}(1)`),
      X.out(`"${w.size}(): " & ${L}.${w.size}()`),
      X.out(`"${w.contiene}(30): " & ${L}.${w.contiene}(30)`),
      X.out(`"${w.indiceDi}(40): " & ${L}.${w.indiceDi}(40)`),
      X.out(`"${w.cancella}(30): " & ${L}.${w.cancella}(30)`), X.out(L),
      X.out(`"${w.cancellaInPosizione}(0): " & ${L}.${w.cancellaInPosizione}(0)`), X.out(L),
      X.set(A, `new ${cl}<Integer>()`), X.call(`${A}.${w.aggiungiInCoda}(50)`), X.call(`${A}.${w.aggiungiInCoda}(60)`),
      X.call(`${L}.${w.concatena}(${A})`), X.out(L),
      X.note(it ? 'Una posizione oltre la fine: l\'eccezione della lezione' : 'A position past the end: the exception of the lesson'),
      X.try([X.call(`${L}.${w.aggiungiInPosizione}(99, 10)`)], [['IndexOutOfRange', 'e', [X.out('e.message')]]]),
    ],
  });
}

function coda(w, lang) {
  const N = `${w.Nodo}<T>`, C = w.c, cl = w.Coda, it = lang === 'it';
  return program({
    name: w.nameCoda, about: w.aboutCoda, mainClass: w.mainCoda, mainXY: { x: 600, y: 40 },
    classes: { [w.Nodo]: nodeClass(w, 40), [cl]: { tparams: ['T'], x: 40, y: 250, attrs: [[w.head, N], [w.tail, N]] } },
    methods: [
      nodeCtor(w),
      { cls: cl, ctor: true, body: [X.set(w.head, 'null'), X.set(w.tail, 'null')] },
      { cls: cl, name: w.isEmpty, ret: [w.vuota, 'Boolean'], body: [X.decl(w.vuota, 'Boolean'), X.set(w.vuota, `${w.head} = null`)] },
      { cls: cl, name: w.enqueue, params: [[w.dato, 'T']], body: [
        X.decl(w.nuovoNodo, N), X.set(w.nuovoNodo, `new ${w.Nodo}<T>(${w.dato})`),
        X.if(`${w.isEmpty}()`, [X.set(w.head, w.nuovoNodo), X.set(w.tail, w.nuovoNodo)], [X.set(`${w.tail}.next`, w.nuovoNodo), X.set(w.tail, w.nuovoNodo)])] },
      { cls: cl, name: w.dequeue, ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'),
        X.if(`${w.isEmpty}()`, [X.throw(`new Exception("${w.emptyQueue}")`)]),
        X.set(w.dato, `${w.head}.${w.dato}`), X.set(w.head, `${w.head}.next`),
        X.if(`${w.head} = null`, [X.set(w.tail, 'null')])] },
      { cls: cl, name: w.peek, ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.if(`${w.isEmpty}()`, [X.throw(`new Exception("${w.emptyQueue}")`)]), X.set(w.dato, `${w.head}.${w.dato}`)] },
      sizeM(w, cl, w.head, w.contatore),
      toStringM(w, cl, w.head, it ? '[TESTA] ' : '[HEAD] ', ' → ', it ? '[FINE]' : '[END]'),
    ],
    main: [
      X.note(it ? 'Prova dei metodi della coda (guarda lo stage)' : 'Test of the methods of the queue (look at the stage)'),
      X.decl(C, `${cl}<String>`), X.set(C, `new ${cl}<String>()`),
      X.out(`"${w.isEmpty}(): " & ${C}.${w.isEmpty}()`),
      X.call(`${C}.${w.enqueue}("Anna")`), X.call(`${C}.${w.enqueue}("Bea")`), X.call(`${C}.${w.enqueue}("Carlo")`), X.out(C),
      X.out(`"${w.peek}(): " & ${C}.${w.peek}()`),
      X.out(`"${w.size}(): " & ${C}.${w.size}()`),
      X.out(`"${w.dequeue}(): " & ${C}.${w.dequeue}()`), X.out(C),
      X.call(`${C}.${w.enqueue}("Dario")`), X.out(C),
      X.while(`not ${C}.${w.isEmpty}()`, [X.out(`"${w.dequeue}(): " & ${C}.${w.dequeue}()`)]),
      X.out(C),
      X.note(it ? 'dequeue sulla coda vuota: l\'eccezione della lezione' : 'dequeue on the empty queue: the exception of the lesson'),
      X.try([X.call(`${C}.${w.dequeue}()`)], [['Exception', 'e', [X.out('e.message')]]]),
    ],
  });
}

function pila(w, lang) {
  const N = `${w.Nodo}<T>`, P = w.p, cl = w.Pila, it = lang === 'it';
  return program({
    name: w.namePila, about: w.aboutPila, mainClass: w.mainPila, mainXY: { x: 600, y: 40 },
    classes: { [w.Nodo]: nodeClass(w, 40), [cl]: { tparams: ['T'], x: 40, y: 250, attrs: [[w.top, N]] } },
    methods: [
      nodeCtor(w),
      { cls: cl, ctor: true, body: [X.set(w.top, 'null')] },
      { cls: cl, name: w.isEmpty, ret: [w.vuota, 'Boolean'], body: [X.decl(w.vuota, 'Boolean'), X.set(w.vuota, `${w.top} = null`)] },
      { cls: cl, name: w.push, params: [[w.dato, 'T']], body: [
        X.decl(w.nuovoNodo, N), X.set(w.nuovoNodo, `new ${w.Nodo}<T>(${w.dato})`), X.set(`${w.nuovoNodo}.next`, w.top), X.set(w.top, w.nuovoNodo)] },
      { cls: cl, name: w.pop, ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.if(`${w.isEmpty}()`, [X.throw(`new Exception("${w.emptyStack}")`)]),
        X.set(w.dato, `${w.top}.${w.dato}`), X.set(w.top, `${w.top}.next`)] },
      { cls: cl, name: w.peek, ret: [w.dato, 'T'], body: [
        X.decl(w.dato, 'T'), X.if(`${w.isEmpty}()`, [X.throw(`new Exception("${w.emptyStack}")`)]), X.set(w.dato, `${w.top}.${w.dato}`)] },
      sizeM(w, cl, w.top, w.contatore),
      toStringM(w, cl, w.top, it ? '[CIMA] ' : '[TOP] ', ' → ', it ? '[FONDO]' : '[BOTTOM]'),
    ],
    main: [
      X.note(it ? 'Prova dei metodi della pila (guarda lo stage)' : 'Test of the methods of the stack (look at the stage)'),
      X.decl(P, `${cl}<Integer>`), X.set(P, `new ${cl}<Integer>()`),
      X.out(`"${w.isEmpty}(): " & ${P}.${w.isEmpty}()`),
      X.call(`${P}.${w.push}(10)`), X.call(`${P}.${w.push}(20)`), X.call(`${P}.${w.push}(30)`), X.out(P),
      X.out(`"${w.peek}(): " & ${P}.${w.peek}()`),
      X.out(`"${w.size}(): " & ${P}.${w.size}()`),
      X.out(`"${w.pop}(): " & ${P}.${w.pop}()`), X.out(P),
      X.call(`${P}.${w.push}(40)`), X.out(P),
      X.while(`not ${P}.${w.isEmpty}()`, [X.out(`"${w.pop}(): " & ${P}.${w.pop}()`)]),
      X.out(P),
      X.note(it ? 'pop sulla pila vuota: l\'eccezione della lezione' : 'pop on the empty stack: the exception of the lesson'),
      X.try([X.call(`${P}.${w.pop}()`)], [['Exception', 'e', [X.out('e.message')]]]),
    ],
  });
}

/* ---------------------------------------- the final exercises ---------------------------------------- */
function rubrica(w, lang, les) {
  const R = w.rubrica, A = w.altriContatti, cl = w.Lista, it = lang === 'it';
  const p = program({
    name: w.nameRubrica, about: w.aboutRubrica, mainClass: w.mainRubrica, mainXY: { x: 600, y: 40 }, classes: {}, methods: [],
    main: [
      X.decl(R, `${cl}<String>`), X.decl(A, `${cl}<String>`), X.decl(w.cercato, 'String'), X.decl(w.posTrovata, 'Integer'), X.decl(w.rimosso, 'String'),
      X.set(R, `new ${cl}<String>()`),
      X.out(it ? '"=== RUBRICA CONTATTI ==="' : '"=== ADDRESS BOOK ==="'),
      X.note(it ? 'Aggiungo contatti con vari metodi' : 'Contacts added with several methods'),
      X.call(`${R}.${w.aggiungiInTesta}("Alice")`), X.call(`${R}.${w.aggiungiInCoda}("Bob")`), X.call(`${R}.${w.aggiungiInCoda}("Charlie")`),
      X.call(`${R}.${w.aggiungiInTesta}("Zoe")`), X.call(`${R}.${w.aggiungiInPosizione}("Marco", 2)`),
      X.out(it ? '"Lista iniziale:"' : '"Initial list:"'), X.out(R), X.out(`"${it ? 'Dimensione' : 'Size'}: " & ${R}.${w.size}()`),
      X.set(w.cercato, '"Marco"'), X.set(w.posTrovata, `${R}.${w.indiceDi}(${w.cercato})`),
      X.out(`"${it ? 'Posizione di ' : 'Position of '}" & ${w.cercato} & ": " & ${w.posTrovata}`),
      X.out(`"${it ? 'Primo contatto' : 'First contact'}: " & ${R}.${w.leggiTesta}()`),
      X.out(`"${it ? 'Ultimo contatto' : 'Last contact'}: " & ${R}.${w.leggiCoda}()`),
      X.out(`"${it ? 'Contatto in posizione 2' : 'Contact at position 2'}: " & ${R}.${w.leggiInPosizione}(2)`),
      X.out(it ? '"Rimuovo \'Bob\'..."' : '"Removing \'Bob\'..."'), X.call(`${R}.${w.cancella}("Bob")`), X.out(R),
      X.out(it ? '"Rimuovo posizione 1..."' : '"Removing position 1..."'), X.set(w.rimosso, `${R}.${w.cancellaInPosizione}(1)`),
      X.out(`"${it ? 'Rimosso' : 'Removed'}: " & ${w.rimosso}`), X.out(R),
      X.out(`"${it ? 'Contiene \'Alice\'? ' : 'Contains \'Alice\'? '}" & ${R}.${w.contiene}("Alice")`),
      X.out(`"${it ? 'Contiene \'Bob\'? ' : 'Contains \'Bob\'? '}" & ${R}.${w.contiene}("Bob")`),
      X.out(`"${it ? 'Dimensione finale' : 'Final size'}: " & ${R}.${w.size}()`),
      X.out(`"${it ? 'Lista vuota? ' : 'Empty list? '}" & ${R}.${w.isEmpty}()`),
      X.set(A, `new ${cl}<String>()`), X.call(`${A}.${w.aggiungiInCoda}("Diana")`), X.call(`${A}.${w.aggiungiInCoda}("Eva")`),
      X.out(it ? '"Concateno altri contatti..."' : '"Joining other contacts..."'), X.call(`${R}.${w.concatena}(${A})`), X.out(R),
      X.out(`"${it ? 'Dimensione finale' : 'Final size'}: " & ${R}.${w.size}()`),
    ],
  });
  return withModule(p, les, w.nameLista, 'url:' + RAW + lang + '/linked_list.fprg');
}

function patata(w, lang, les) {
  const it = lang === 'it', cl = w.Coda, C = w.coda;
  const p = program({
    name: w.nameCodaEx, about: w.aboutPatata, mainClass: w.mainCodaEx, mainXY: { x: 600, y: 40 }, classes: {}, methods: [],
    main: [],
  });
  const mc = M.mainClass(p);
  const f = M.makeFunction(w.patata, { params: [{ name: w.giocatori, type: 'String', array: true }, { name: w.k, type: 'Integer' }], cls: mc.id, visibility: 'public', static: true, body: [
    X.decl(C, `${cl}<String>`), X.decl(`${w.i}, j`, 'Integer'), X.decl(`${w.giocatore}, ${w.eliminato}, ${w.vincitore}`, 'String'),
    X.set(C, `new ${cl}<String>()`),
    X.for(w.i, '0', `Size(${w.giocatori}) - 1`, [X.call(`${C}.${w.enqueue}(${w.giocatori}[${w.i}])`)]),
    X.out(`"${it ? 'Inizio gioco' : 'Start'}: " & ${C}`),
    X.while(`${C}.${w.size}() > 1`, [
      X.note(it ? 'k - 1 passaggi: chi ha la patata la passa ed esce dalla testa per rientrare in fondo' : 'k - 1 passes: who holds the potato passes it, leaves the head and enters again at the end'),
      X.for('j', '1', `${w.k} - 1`, [X.set(w.giocatore, `${C}.${w.dequeue}()`), X.call(`${C}.${w.enqueue}(${w.giocatore})`)]),
      X.note(it ? 'Al k-esimo passaggio chi ha la patata è eliminato: esce e non rientra' : 'At the k-th pass who holds the potato is out: leaves and does not enter again'),
      X.set(w.eliminato, `${C}.${w.dequeue}()`),
      X.out(`"${it ? 'Eliminato' : 'Out'}: " & ${w.eliminato} & "  →  " & ${C}`)]),
    X.set(w.vincitore, `${C}.${w.peek}()`)] });
  M.setRets(f, [{ name: w.vincitore, type: 'String' }]);
  p.functions.push(f);
  const g = (n, names, k) => [X.decl(`${w.gruppo}${n}`, 'String', names.length), ...names.map((x, i) => X.set(`${w.gruppo}${n}[${i}]`, `"${x}"`)),
    X.out(`"${it ? 'Vincitore' : 'Winner'}: " & ${w.patata}(${w.gruppo}${n}, ${k})`), X.out('""')];
  p.functions[0].body = [
    ...g(1, ['Anna', 'Bea', 'Carlo', 'Dario', 'Elena'], 3),
    ...g(2, ['Marco', 'Luigi', 'Sofia', 'Giulia'], 2),
    ...g(3, ['Solo'], 5),
  ];
  return withModule(p, les, w.nameCoda, 'url:' + RAW + lang + '/queue.fprg');
}

function parentesi(w, lang, les) {
  const it = lang === 'it', cl = w.Pila, P = w.pila;
  const p = program({ name: w.namePilaEx, about: w.aboutParentesi, mainClass: w.mainPilaEx, mainXY: { x: 600, y: 40 }, classes: {}, methods: [], main: [] });
  const mc = M.mainClass(p);
  const bil = M.makeFunction(w.bil, { params: [{ name: w.espressione, type: 'String' }], cls: mc.id, visibility: 'public', static: true, body: [
    X.decl(P, `${cl}<String>`), X.decl('i', 'Integer'), X.decl(`${w.ch}, ${w.aperta}`, 'String'), X.decl(w.ok, 'Boolean'),
    X.set(P, `new ${cl}<String>()`), X.set(w.ok, 'true'), X.set('i', '0'),
    X.note(it ? 'Un carattere alla volta, finché le parentesi tornano' : 'One character at a time, while the brackets match'),
    X.while(`i < Len(${w.espressione}) and ${w.ok}`, [
      X.set(w.ch, `Char(${w.espressione}, i)`),
      X.if(`${w.ch} = "(" or ${w.ch} = "[" or ${w.ch} = "{"`, [X.call(`${P}.${w.push}(${w.ch})`)], [
        X.if(`${w.ch} = ")" or ${w.ch} = "]" or ${w.ch} = "}"`, [
          X.if(`${P}.${w.isEmpty}()`, [X.set(w.ok, 'false')], [
            X.set(w.aperta, `${P}.${w.pop}()`),
            X.if(`not ${w.corr}(${w.aperta}, ${w.ch})`, [X.set(w.ok, 'false')])])])]),
      X.set('i', 'i + 1')]),
    X.note(it ? 'Alla fine la pila deve essere vuota' : 'At the end the stack must be empty'),
    X.if(w.ok, [X.set(w.ok, `${P}.${w.isEmpty}()`)])] });
  M.setRets(bil, [{ name: w.ok, type: 'Boolean' }]);
  const corr = M.makeFunction(w.corr, { params: [{ name: w.aperta, type: 'String' }, { name: w.chiusa, type: 'String' }], cls: mc.id, visibility: 'private', static: true, body: [
    X.decl(w.sì, 'Boolean'),
    X.set(w.sì, `(${w.aperta} = "(" and ${w.chiusa} = ")") or (${w.aperta} = "[" and ${w.chiusa} = "]") or (${w.aperta} = "{" and ${w.chiusa} = "}")`)] });
  M.setRets(corr, [{ name: w.sì, type: 'Boolean' }]);
  p.functions.push(bil, corr);
  const tests = ['{[()]}', '{[(])}', '((()))', '(]', '{[}', ''], exp = [true, false, true, false, false, true];
  p.functions[0].body = [
    X.decl(w.test, 'String', tests.length), X.decl(w.atteso, 'Boolean', tests.length), X.decl('i', 'Integer'), X.decl(w.risultato, 'Boolean'), X.decl(w.esito, 'String'),
    ...tests.map((t, i) => X.set(`${w.test}[${i}]`, `"${t}"`)), ...exp.map((x, i) => X.set(`${w.atteso}[${i}]`, String(x))),
    X.for('i', '0', `${tests.length - 1}`, [
      X.set(w.risultato, `${w.bil}(${w.test}[i])`),
      X.if(`${w.risultato} = ${w.atteso}[i]`, [X.set(w.esito, '"✓"')], [X.set(w.esito, '"✗"')]),
      X.out(`${w.esito} & " '" & ${w.test}[i] & "' → " & ${w.risultato}`)]),
  ];
  return withModule(p, les, w.namePila, 'url:' + RAW + lang + '/stack.fprg');
}

/* ---------------------------------------- the files ---------------------------------------- */
if (require.main === module) {
  for (const lang of ['it', 'en']) {
    const w = W[lang], dir = path.join(__dirname, '..', 'examples', lang);
    const L = lista(w, lang), C = coda(w, lang), P = pila(w, lang);
    // the stages: nodes and pointers for the three structures, the game and the brackets for the exercises
    const loc = (cls, prev) => Object.assign({ nuovo: `${cls}.*.${w.nuovoNodo}`, corrente: `${cls}.*.${w.corrente}`, metodi: `${cls}.*` }, prev ? { precedente: `${cls}.*.${w.precedente}` } : {});
    L.stages = stages('nodes.flstage', Object.assign({ struttura: `${w.mainLista}.Main.${w.l}`, altra: `${w.Lista}.${w.concatena}.${w.altraLista}` }, loc(w.Lista, true)));
    C.stages = stages('nodes.flstage', Object.assign({ struttura: `${w.mainCoda}.Main.${w.c}` }, loc(w.Coda)));
    P.stages = stages('nodes.flstage', Object.assign({ struttura: `${w.mainPila}.Main.${w.p}` }, loc(w.Pila)));
    const R = rubrica(w, lang, L), H = patata(w, lang, C), B = parentesi(w, lang, P);
    R.stages = stages('nodes.flstage', { struttura: `${w.mainRubrica}.Main.${w.rubrica}`, metodi: `${w.Lista}.*`, altra: `${w.mainRubrica}.Main.${w.altriContatti}` });
    H.stages = stages('hot_potato.flstage', { coda: `${w.mainCodaEx}.${w.patata}.${w.coda}`, eliminato: `${w.mainCodaEx}.${w.patata}.${w.eliminato}`, k: `${w.mainCodaEx}.${w.patata}.${w.k}`, partita: `${w.mainCodaEx}.${w.patata}` });
    B.stages = stages('brackets.flstage', { pila: `${w.mainPilaEx}.${w.bil}.${w.pila}`, espressione: `${w.mainPilaEx}.${w.bil}.${w.espressione}`, i: `${w.mainPilaEx}.${w.bil}.i`, ok: `${w.mainPilaEx}.${w.bil}.${w.ok}`, controllo: `${w.mainPilaEx}.${w.bil}` });
    // execution: with a stage at Instant (the animations set the pace), 1×; the methods given ready are not shown
    for (const x of [L, C, P, R, H, B]) { x.speed = 'instant'; x.stageSpeed = 1; }
    L.hidden = [`${w.Nodo}.${w.Nodo}`, `${w.Lista}.toString`]; C.hidden = [`${w.Nodo}.${w.Nodo}`, `${w.Coda}.toString`]; P.hidden = [`${w.Nodo}.${w.Nodo}`, `${w.Pila}.toString`];
    R.hidden = [w.Nodo, w.Lista]; H.hidden = [w.Nodo, w.Coda]; B.hidden = [w.Nodo, w.Pila];
    const files = { linked_list: L, queue: C, stack: P, address_book: R, hot_potato: H, brackets: B };
    for (const [id, p] of Object.entries(files)) {
      const xml = M.serializeFprg(p).replace(/<attribute name="saved" value="[^"]*"\/>/, '<attribute name="saved" value="2026-12-17 08:00:00 AM"/>');
      fs.writeFileSync(path.join(dir, id + '.fprg'), xml);
    }
    console.log(lang, Object.keys(files).join(', '));
  }
}
module.exports = { W };
