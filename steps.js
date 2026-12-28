// The steps of a sitting: read a word, mole talk, find the sign, a page of Ed's book, a new letter. Each is over when the orange button is pressed.
import { after, found, isStar, record } from './brain.js';
import { DIRT, STAR, dig, shake, show, trace, unshow } from './dig.js';
import { INK, Mole } from './ed.js';
import { any, clear, ed, encore, enter, game, gate, nap, perform, save, speaker, stage } from './game.js';
import { SPAN } from './letters.js';
import { Thing, ease, svg } from './move.js';
import { picture } from './pictures.js';
import { Rail } from './rail.js';
import * as sound from './sound.js';
import { TILE, print } from './stage.js';
import { PAGES, WORDS } from './words.js';

const L = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const YES = ['yes-1', 'yes-2', 'yes-3'], WHAT = ['what-1', 'what-2', 'what-3'];
/** Remembers how a step went. True if it was a brand new word. */
function remember(step, how = {}) { const isNew = step.kind === 'word' && !game.state.got[step.id]; game.state = record(game.state, { ...step, ...how, time: Date.now() }); game.day = after(game.day, step, isNew); save(); return isNew; }

// ---------- which one? ----------
/** Windows to choose from. Resolves when the right one is tapped. `oops(turn, id, n)` is what happens after the n-th mistake. */
function pick(me, options, draw, answer, { oops, ready = nap(550) }) {
  const wins = stage.windows(options, draw), good = wins.find((w) => w.id === answer), right = gate(), wrong = []; let hold = 0, over = false; ed.lookAt(0, -5); sound.fx('pop');
  me.refit = () => { const place = stage.sill(wins.length); wins.forEach((w, i) => { const { x, y } = place(i); w.set({ x, y }); }); };
  for (const w of wins) me.tap(w, () => {
    if (over || performance.now() < hold) return; const turn = me.turn(); if (w === good) { over = true; right.open(); return; }
    hold = performance.now() + 900; if (!wrong.includes(w.id)) wrong.push(w.id); sound.fx('wrong'); shake(w, me.signal); ed.face('ask'); oops(turn, w.id, wrong.length);
  }, { label: `Picture ${wins.indexOf(w) + 1}`, ready });
  return { right, wrong, good, wins, show(turn) { show(good, me.signal); turn.point(good.x, good.y + 20); } };
}
/** Yes! The right one shines, and the others go. */
async function yes(me, id, { wins, good }) {
  me.refit = null; unshow(good); good.el.classList.add('yes'); sound.fx('right'); ed.face('joy').lookAt(0, 0);
  for (const w of wins) if (w !== good) w.to({ s: 0 }, 220, ease.in, me.signal); good.to({ s: 1.12 }, 220, ease.back, me.signal); await me.say(any(YES), 0.05, `w-${id}`); good.to({ y: stage.top - 120 }, 380, ease.in, me.signal).then(() => stage.clear('high'));
}

// ---------- reading a word: dig up the missing letter, slide the cart, then show what it means ----------
export async function word(step) {
  const me = enter('word'), { id, own } = step, w = `w-${id}`, many = found(game.state).length; clear(); ed.reset(); ed.lookAt(0, 4); sound.prepare(...sound.banksFor(w, id, `s-${id}`, 'snd-a'));
  const { tiles } = stage.hang(WORDS[id].units, step.dig); tiles.forEach((t, i) => { const { y } = t; t.set({ y: y - 70, o: 0 }); t.to({ y, o: 1 }, 260 + i * 80, ease.back); }); sound.fx('clunk'); await me.wait(350);
  if (step.letter) await dig(me, step);
  const rail = new Rail(me, id); await rail.ready;
  if (step.show) { await me.say('watch'); await rail.show(); rail.stop(); await me.say(0.1, w); ed.face('joy'); await me.wait(350); ed.face('happy'); await rail.back(); }
  if (!own) { // he slides the cart first, and then the pictures come
    const across = gate(); let line = many < 3 ? 'yours' : 'slide';
    const ask = async (turn = me.turn(), key = line) => { turn.again = () => ask(); if (many < 3) rail.hint(turn); await turn.say(key); turn.remind((i) => { rail.hint(turn); return turn.say(i === 1 ? 'loud' : 'slide'); }); };
    rail.idle = (done) => { if (done) across.open(); else ask(me.turn(), 'keep'); }; ask(); rail.free(); await across; line = 'slide'; me.turn(); ed.face('ask'); await me.wait(200);
  }
  // Give a familiar word a moment on its own. He can still reach for the cart.
  if (own) {
    const turn = me.turn(), slid = gate();
    rail.idle = () => slid.open();
    rail.free();
    turn.say('what-3');
    await Promise.race([me.wait(4200), slid]);
    me.turn();
  }
  const what = own ? (many % 2 ? 'own' : 'own2') : any(WHAT);
  const ask = async (turn = me.turn(), key = what) => { turn.again = () => ask(); await turn.say(key); turn.remind((i) => { if (own && !i) { rail.hint(turn); return turn.say('help'); } return turn.say(i ? 'pic' : what); }); };
  const choice = pick(me, step.options, picture, id, { oops: async (turn, other, n) => {
    rail.stop(); await turn.say('that', `w-${other}`); await turn.live(rail.back());
    if (n > 1) { await turn.live(rail.show()); rail.stop(); await turn.say(0.1, w); choice.show(turn); await turn.say('pic'); rail.free(); turn.remind(() => { choice.show(turn); return turn.say('pic'); }); } // twice wrong: Mo reads it, and shows which one it is
    else { rail.free(); rail.hint(turn); await turn.say('look'); turn.remind((i) => { if (!i) rail.hint(turn); return turn.say(i ? 'pic' : 'slide'); }); }
  } }); rail.idle = (done) => { const turn = me.turn(); turn.again = () => ask(); if (done) ask(turn, 'pic'); else ask(turn, 'keep'); }; ask(me.turn(), own ? 'pic' : what); rail.free();
  await choice.right; rail.stop(); const { wrong } = choice, helped = !own || rail.far > 0 || wrong.length > 1, had = isStar(game.state, id), isNew = remember(step, { wrong, helped }), star = !had && isStar(game.state, id);
  await yes(me, id, choice); stage.cart.to({ x: stage.right + 80 }, 700, ease.in, me.signal); sound.fx('clunk'); stage.join(me.signal); await me.wait(320); await perform(me, id); ed.face('joy');
  if (star) { const s = stage.put(STAR, { x: stage.word.right * 0.8, y: TILE.y - 46, s: 4, o: 0 }, 'under'); sound.fx('star'); s.to({ s: 1.2, o: 1 }, 380, ease.back); stage.burst(s.x, s.y, STAR, { n: 10, speed: 220, up: 200, size: 0.5 }); await me.say('star'); }
  else if (own && !wrong.length && !helped) await me.say('good-4'); else if (wrong.length) await me.say('good-5'); else if (isNew && many < 4) await me.say(many ? 'good-3' : 'good-1');
  ed.face('happy'); encore(me, id, [stage.sign, ...tiles]); await me.orange();
}

// ---------- mole talk: a listening game, with nothing to read ----------
export const HOLE = '<ellipse cx="0" cy="2" rx="62" ry="13" fill="#3B2219"/><path d="M-66 4 C-60 -14 -40 -10 -34 -4 M66 4 C60 -14 40 -10 34 -4" fill="none" stroke="#6B3F2A" stroke-width="13" stroke-linecap="round"/>';
/** Mo comes up out of the grass. Returns him, and the way back down. */
export async function popUp(me, x, s = 1.15) {
  const mo = new Mole(); mo.root.set({ x, y: 120, s }); stage.layer.cast.append(mo.el); stage.living.add(mo); me.after(() => stage.drop(mo)); speaker(mo);
  const hole = stage.put(HOLE, { x, y: 6, s: 0 }, 'under'); sound.fx('dig'); stage.burst(x, 0, DIRT, { n: 14, up: 300 }); hole.to({ s: 1 }, 260, ease.back); await mo.root.to({ y: 4 }, 520, ease.back, me.signal);
  return { mo, async down() { await mo.root.to({ y: 130 }, 320, ease.in, me.signal); hole.to({ s: 0 }, 200); speaker(null); } };
}
export async function talk(step) {
  const me = enter('talk'), { id } = step; clear(); stage.word = null; ed.reset(); ed.lookAt(4, 2); ed.root.to({ x: -84 }, 420, ease.both, me.signal); sound.prepare(...sound.banksFor(`w-${id}`, id, `s-${id}`)); const { mo, down } = await popUp(me, 92);
  const marks = sound.marksOf(id), vowel = WORDS[id].units.findIndex((u) => 'aeiouE'.includes(u[0])), cuts = step.level === 0 ? [marks.length - 1] : step.level === 1 ? [Math.max(1, vowel)] : marks.map((_, i) => i).slice(1), edges = [0, ...cuts.map((i) => marks[i]?.at ?? 0), sound.lengthOf(id)]; // "be… d", then "b… ed", then "b… e… d"
  const tell = async (turn) => { for (let i = 0; i < edges.length - 1; i++) { mo.all.to({ y: -6 }, 120).then(() => mo.all.to({ y: 0 }, 160)); await turn.live(sound.piece(id, edges[i], edges[i + 1])); await turn.wait(step.level === 2 ? 330 : 520); } };
  const ask = async (turn = me.turn(), lead = []) => { turn.again = () => ask(); if (lead.length) { await turn.say(...lead); await tell(turn); } await tell(turn); await turn.say('guess'); turn.remind(async (i) => { if (i) return turn.say('pic'); await tell(turn); return turn.say('guess'); }); };
  // The family visit is a listening turn. Let him hear mmm...om before seeing pictures.
  if (step.visit) {
    const turn = me.turn();
    await turn.say('talk-2');
    await turn.wait(360);
    await tell(turn);
    await turn.say('guess');
    await turn.wait(800);
  }
  const choice = pick(me, step.options, picture, id, { ready: nap(step.visit ? 260 : 1500), oops: async (turn, other, n) => { await turn.say('that', `w-${other}`); await turn.wait(200); if (n > 1 || step.options.length < 3) choice.show(turn); await ask(turn); } });
  if (step.visit) {
    const turn = me.turn(); turn.again = () => ask();
    turn.remind(() => ask());
  } else ask(me.turn(), game.state.talk < 3 ? ['talk-1'] : ['talk-2']);
  await choice.right; if (!step.visit) remember(step, { wrong: choice.wrong }); mo.look('happy'); await yes(me, id, choice); down(); ed.root.to({ x: 0 }, 320, ease.both, me.signal); await me.wait(420); await perform(me, id); encore(me, id); await me.orange();
}

// ---------- signs: hear a word, find it in print ----------
/** A word on a card, as big as it can be. */
const card = (id) => { const wide = [...id].reduce((sum, c) => { const [a, b] = SPAN[c.toLowerCase()]; return sum + (b - a + 9) / 100; }, 0), size = Math.min(64, 108 / wide); return print(id, 0, size * 0.27, size); };
export async function signs(step) {
  const me = enter('signs'), { id } = step; clear(); stage.word = null; stage.moveIn(0); ed.reset(); ed.face('ask'); sound.prepare(...sound.banksFor(`w-${id}`, id, `s-${id}`));
  const ask = async (turn = me.turn()) => { turn.again = () => ask(); await turn.say('sign', `w-${id}`); turn.remind(() => turn.say('sign', `w-${id}`)); };
  const choice = pick(me, step.options, card, id, { ready: nap(1300), oops: async (turn, other, n) => { await turn.say('signsays', `w-${other}`); await turn.wait(200); if (n > 1 || step.options.length < 3) choice.show(turn); ask(turn); } }); ask();
  await choice.right; remember(step, { wrong: choice.wrong }); await yes(me, id, choice); await perform(me, id); encore(me, id); await me.orange();
}

// ---------- Ed's book ----------
let pen; const widthOf = (t, size) => { pen ??= document.createElement('canvas').getContext('2d'); pen.font = `700 ${size}px Andika`; return pen.measureText(t).width; };
/** Opens the book in the tunnel at this page. Returns its words, each something to tap. */
function open({ words }) {
  stage.clear('under'); stage.word = null; const wide = Math.min(stage.W - 16, 620), tall = 186, most = wide - 44, top = 40, fits = (l, size) => l.reduce((sum, v) => sum + v.w + size * 0.34, size * -0.34); let size = 66, lines;
  do { size -= 3; lines = [[]]; for (const word of words) { const v = { word, w: widthOf(word.show, size) }; if (lines.at(-1).length && fits([...lines.at(-1), v], size) > most) lines.push([]); lines.at(-1).push(v); } } while (size > 33 && (lines.length > 2 || lines.some((l) => fits(l, size) > most)));
  if (lines.length === 2 && lines[1].length === 1 && lines[0].length > 2) lines[1].unshift(lines[0].pop()); // no word all alone on the second line
  const w = wide / 2, book = stage.put(`<rect x="${-w}" y="0" width="${wide}" height="${tall}" rx="14" fill="#C74A05" ${L(4)}/><path d="M${8 - w} 10 Q${-w / 2} -2 0 12 Q${w / 2} -2 ${w - 8} 10 V${tall - 12} Q${w / 2} ${tall - 24} 0 ${tall - 10} Q${-w / 2} ${tall - 24} ${8 - w} ${tall - 12}Z" fill="#FFFDF4" ${L(3)}/>`, { y: top + 240 }, 'under'), out = []; book.to({ y: top }, 380, ease.back);
  lines.forEach((l, n) => { let x = -fits(l, size) / 2; const y = tall / 2 + (n - (lines.length - 1) / 2) * size * 1.18; for (const v of l) {
    const t = new Thing(svg('g', { class: 'sign' }, `<rect class="card" x="${-v.w / 2 - 7}" y="${size * -0.56}" width="${v.w + 14}" height="${size * 1.12}" rx="12" fill="#FFFDF4"/>${print(v.word.show, 0, size * 0.3, size)}`), { x: x + v.w / 2, y }); Object.assign(t, v.word, { spot: { x: x + v.w / 2, y: top + y + 16 } }); book.el.append(t.el); out.push(t); x += v.w + size * 0.34; } });
  return out;
}
const mark = (words, i) => words.forEach((t, k) => t.el.querySelector('.card').setAttribute('fill', k === i ? '#FFE27A' : '#FFFDF4'));
/** Says one word on a page, in slow motion first if it isn't solid yet. */
async function sayWord(turn, id) { if (id !== 'a' && (game.state.got[id]?.s ?? 1) < 3 && sound.marksOf(id).length) { await turn.live(sound.piece(id, 0, sound.lengthOf(id))); await turn.wait(120); } return turn.say(`w-${id}`); }
/** Reads the whole page, and each word lights up as it comes. */
async function readOut(me, { id }, words) {
  const long = sound.seconds([`p-${id}`]) - 0.2, sum = words.reduce((n, w) => n + w.show.length + 1.5, 0); let t = 0.05; for (const [i, w] of words.entries()) { me.wait(t * 1000).then(() => mark(words, i)); t += (long * (w.show.length + 1.5)) / sum; }
  await me.say(`p-${id}`); mark(words, -1);
}
export async function page(step) {
  const me = enter('page'), p = PAGES.find((x) => x.id === step.id), first = !Object.keys(game.state.read).length, read = gate(); clear(); ed.reset(); ed.lookAt(0, 5); sound.prepare('book', ...sound.banksFor(...p.words.map((w) => w.id))); const words = open(p); let i = 0; sound.fx('whoosh');
  const ask = async (turn = me.turn(), ...keys) => { turn.again = () => ask(me.turn(), 'touch'); turn.point(words[i].spot.x, words[i].spot.y); if (keys.length) await turn.say(...keys); turn.remind((n) => { turn.point(words[i].spot.x, words[i].spot.y); return turn.say(n || !i ? 'touch' : 'next'); }, 5); };
  words.forEach((t, k) => me.tap(t, async () => {
    if (me.busy || i >= words.length) return; if (k > i) { ask(); return; } const turn = me.turn(); t.to({ s: 1.12 }, 120, ease.back).then(() => t.to({ s: 1 }, 160)); if (k < i) { await sayWord(turn, t.id); ask(turn); return; }
    me.busy = true; await sayWord(turn, t.id); me.busy = false; i += 1; if (i === words.length) { read.open(); return; } mark(words, i); turn.again = () => ask(me.turn(), 'touch'); turn.remind((n) => { turn.point(words[i].spot.x, words[i].spot.y); return turn.say(n ? 'touch' : 'next'); }, 4);
  }, { label: t.show, ready: nap(300) }));
  mark(words, 0); ask(me.turn(), first ? 'page-1' : 'page-2', 0.2, 'touch'); await read; me.busy = true; mark(words, -1); remember(step); await me.wait(250); await me.say('whole'); await readOut(me, p, words);
  await perform(me, p.id, { page: true, quiet: true }); ed.face('joy'); await me.say('good-2'); ed.face('happy'); me.busy = false; encore(me, p.id, [], { page: true }); await me.orange();
}
/** The whole book, to read again and again: every page he has read, with arrows. Tap a word to hear it, or orange to see it happen. */
export function book(home) {
  const list = PAGES.filter((p) => game.state.read[p.id]); let at = list.length - 1; if (!list.length) { home(); return; }
  (async function show() {
    const me = enter('book'), p = list[at], [l, r] = ['left', 'right'].map((k) => document.getElementById(k)); clear(); ed.reset(); ed.lookAt(0, 5); sound.prepare('book', ...sound.banksFor(...p.words.map((w) => w.id))); const words = open(p); sound.fx('whoosh');
    l.hidden = r.hidden = false; l.disabled = at === 0; r.disabled = at === list.length - 1; me.tap(l, () => { at -= 1; show(); }); me.tap(r, () => { at += 1; show(); });
    words.forEach((t, k) => me.tap(t, async () => { if (me.busy) return; const turn = me.turn(); mark(words, k); await sayWord(turn, t.id); mark(words, -1); }, { label: t.show }));
    for (;;) { await me.orange({ small: true, quiet: true }); me.busy = true; await readOut(me, p, words); await perform(me, p.id, { page: true, quiet: true }); me.busy = false; }
  })();
}

// ---------- a new letter ----------
export async function letter(step) { const me = enter('letter'); clear(); stage.word = null; stage.moveIn(0); ed.reset(); ed.face('wow'); sound.fx('dig'); await me.say('ready'); await trace(me, step.id); remember(step); ed.face('joy'); await me.say('good-2'); await me.orange(); }
