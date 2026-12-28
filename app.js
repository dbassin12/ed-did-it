// Runs the game: the title, the egg on the first day, waking Ed up, the shelf of words, one sitting after another, good night, and the page for grown-ups.
//   first day: title -> egg -> read "Ed" and two more words -> good night          after that: title -> wake Ed -> shelf -> sitting -> good night
import { peek } from './family.js';
import { visit } from './hello.js';
import { ART } from './art.js';
import { bringBack, found, isStar, morning, readable, record, startOver, toggle } from './brain.js';
import { DIRT, STAR } from './dig.js';
import { INK } from './ed.js';
import { $, clear, ed, enter, game, gate, keepOld, link, named, nap, perform, press, recall, save, stage, surely } from './game.js';
import { ease, tween } from './move.js';
import { trailButton, openTrail, exitTrail, outing } from './trail.js';
import { regular, completed } from './regular.js';
import { practice } from './play.js';
import * as sound from './sound.js';
import { print } from './stage.js';
import { HOLE, book, letter, page, popUp, signs, talk, word } from './steps.js';
import { ALPHABET, ORDER, WORDS } from './words.js';

const STEPS = { word, talk, signs, page, letter };
/** An empty stage in daylight, with Ed in the middle. */
const settle = () => { clear(); stage.clear('far'); stage.word = null; if (stage.dark) stage.evening(0, 700); ed.reset(); stage.layer.cast.append(ed.el); };

/** One step after another until it is time for bed. Leaving for another screen stops it. */
async function sitting() {
  settle(); game.day ??= morning();
  for (;;) {
    const step = game.step = regular(game.state, game.day);
    if (step.kind === 'night') return night();
    if (step.kind === 'outing') {
      await outing(step.choices, (trip, result) => {
        const {state,day} = completed(game.state, game.day, trip, result);
        game.day = day;
        if (state !== game.state) { game.state = state; save(); }
      });
    } else await STEPS[step.kind](step);
  }
}

// ---------- the first day ----------
const PARTY = ['#FF5C7A', '#FFC928', '#4C9BE8', '#6CBF4B', '#A66BD9'].map((c, i) => (i % 2 ? `<circle r="5" fill="${c}"/>` : `<rect x="-5" y="-3.500" width="10" height="7" rx="1.500" fill="${c}"/>`));
async function hatch() {
  const me = enter('egg'); settle(); ed.root.set({ o: 0 }); me.after(() => ed.reset()); const { mo, down } = await popUp(me, 78, 1.2); mo.pawr.to({ r: -30, y: -46 }, 200); await me.say(named('hi')); mo.pawr.to({ r: 0, y: -16 }, 200);
  const X = -52, egg = stage.put(ART.egg, { x: X, y: 150, s: 1.7 }, 'cast'), hole = stage.put(HOLE, { x: X, y: 6, s: 0 }, 'under'); sound.fx('dig'); hole.to({ s: 1.1 }, 260); stage.burst(X, 0, DIRT, { n: 18, up: 320 }); await egg.to({ y: 2 }, 620, ease.back, me.signal); hole.to({ s: 0 }, 300); sound.fx('land'); await me.say('found');
  const wobble = async (n, d) => { for (let i = 0; i < n; i++) for (const r of [d, -d]) await egg.to({ r }, 90, ease.both, me.signal); await egg.to({ r: 0 }, 90, ease.both, me.signal); };
  let taps = 0, hold = 0; const out = gate(), ask = async (turn = me.turn()) => { turn.again = () => ask(); await turn.say(`egg-${taps + 1}`); turn.remind(() => { wobble(1, 7); turn.point(X, -50); return turn.say('egg-1'); }); };
  me.tap(egg, () => {
    if (taps > 2 || performance.now() < hold) return; const turn = me.turn(); hold = performance.now() + 550; taps += 1; sound.fx('crack'); if (taps === 3) { out.open(); return; }
    egg.el.insertAdjacentHTML('beforeend', ART[`crack${taps}`]); wobble(2 + taps, 8); ask(turn);
  }, { label: 'Tap the egg' }); ask(); await out;
  await wobble(4, 11); sound.fx('bang'); egg.el.innerHTML = ART.shellLow; const lid = stage.put(ART.shellTop, { x: X, y: 0, s: 1.7 }, 'near'); lid.to({ x: -240, y: -260, r: -300 }, 900, ease.out).then(() => lid.el.remove());
  stage.burst(X, -60, PARTY, { n: 34, speed: 330, up: 280, fall: 620, life: 1800 }); ed.root.set({ x: X, y: -14, o: 1, s: 0.9 }); stage.layer.cast.append(ed.el, egg.el); ed.face('wow'); await ed.root.to({ y: -34 }, 260, ease.back, me.signal); await me.say('ed-hi'); ed.face('joy');
  await me.say('baby'); egg.to({ o: 0 }, 300).then(() => egg.el.remove()); ed.root.to({ y: 0, s: 1 }, 300, ease.drop, me.signal); await me.say('only'); ed.face('happy'); await me.say('ed-wow'); await me.wait(200); ed.face('ask'); await me.say('cant'); await me.say('deal'); ed.face('joy'); await me.say('ed-hi'); await me.say('first');
  await down(); await ed.root.to({ x: 0 }, 300, ease.both, me.signal); game.day = morning(); sitting();
}

// ---------- Ed in bed ----------
const MOON = '<circle r="34" fill="#FFF3C4"/><circle cx="-9" cy="-8" r="6" fill="#F0DFA0"/><circle cx="11" cy="7" r="8" fill="#F0DFA0"/><circle cx="-6" cy="15" r="4" fill="#F0DFA0"/>', TWINKLE = '<path d="M0 -6 L1.600 -1.600 L6 0 L1.600 1.600 L0 6 L-1.600 1.600 L-6 0 L-1.600 -1.600Z" fill="#FFF3C4"/>';
function nightSky() {
  const { left, right, top, W } = stage, moon = stage.put(MOON, { x: right - W * 0.2, y: top + 120, o: 0 }, 'far'); moon.to({ o: 1 }, 900);
  for (let i = 0; i < 16; i++) { const x = left + ((i * 0.7549 + 0.06) % 1) * W, y = top + 30 + ((i * 0.5698 + 0.3) % 1) * 230; if (Math.hypot(x - moon.x, y - moon.y) > 60) stage.put(TWINKLE, { x, y, s: 0.7 + (i % 3) * 0.35, o: 0 }, 'far').to({ o: 1 }, 700 + i * 90); }
}
const BED = { x: 6, y: 0, s: 1.35 };
/** Ed under his blanket. Returns the way to get him out again. */
function tuckIn(bed = stage.put(ART.bed, BED, 'far'), wake = null) {
  const quilt = stage.put(ART.blanket, { x: 34, y: -22, s: 1.5 }, 'near'); ed.reset(); ed.face('sleep'); ed.tail.set({ o: 0 }); ed.shade.set({ o: 0 }); ed.root.set({ x: -14, y: -30, r: -8 });
  // Small fingers often land on the blanket covering Ed.
  if (wake) for (const part of [bed, quilt]) wake.scene.tap(part, wake.open);
  return () => { bed.el.remove(); quilt.el.remove(); ed.reset(); };
}
/** A little snore now and then, with a z floating up. Returns the way to stop. */
function snore(me) {
  let on = true; (async () => { while (on && !me.gone) { sound.fx('snore'); const z = stage.put(ART.z, { x: 40, y: -160, s: 0.5 }, 'top'); z.to({ x: 76, y: -260, s: 1.3 }, 1900, ease.out).then(() => z.el.remove()); z.to({ o: 0 }, 1900, ease.in); await me.wait(3200); } })();
  return () => { on = false; };
}
async function wakeUp() {
  const me = enter('wake'), awake = gate(); settle(); stage.moveIn(0);
  const up = tuckIn(undefined, { scene: me, open: awake.open }), quiet = snore(me); me.after(up);
  const ask = async (turn = me.turn()) => { turn.again = () => ask(); await turn.say('wake'); turn.remind(() => { turn.point(0, -110); return turn.say('wake'); }); }; ask(); me.tap(ed, awake.open, { label: 'Wake Ed up' }); await awake;
  me.turn(); quiet(); sound.hush(); ed.face('yawn'); sound.fx('up'); await ed.all.to({ sy: 1.08 }, 260, ease.out, me.signal); await ed.all.to({ sy: 1 }, 200, ease.both, me.signal); up(); ed.face('wow'); sound.fx('morning'); await me.say('ed-hi'); ed.face('joy'); await me.say(named('back')); game.day = morning(); home();
}
async function night() {
  const me = enter('night'), n = game.day.words.length; clear(); ed.reset(); ed.face('yawn'); stage.evening(1, 1800, me.signal); nightSky(); sound.fx('night');
  // Bedtime is a short ending, even if the very last word was already “bed”.
  stage.word = null;
  const bed = stage.put(ART.bed, { ...BED, o: 0 }, 'far');
  bed.to({ o: 1 }, 850); await ed.root.to({ x: 118 }, 850, ease.both, me.signal);
  sound.fx('hop'); const from = ed.root.x; ed.root.set({ sx: -1 }); await tween(520, (p) => ed.root.set({ x: from + (-14 - from) * p, y: -30 * p - 440 * p * (1 - p) }), ease.line, me.signal);
  const up = tuckIn(bed); me.after(up); sound.fx('land'); const { day } = game; game.state = record(game.state, { kind: 'night', id: 'night', time: Date.now() }); game.day = null; save(); await me.wait(500); await me.say('night'); const quiet = snore(me); await me.wait(900);
  if (n > 1 && n < 13) await me.say('today', `n-${n}`, 0.05, 'words'); if (day.paged && day.words.length > 3) await me.say('grown'); await me.say(named('bye')); await me.wait(1500);
  me.again = () => me.say('more'); me.tap(ed, () => sound.fx('snore'), { label: 'Ed is asleep' }); await me.orange({ small: true, quiet: true }); quiet(); up(); await stage.evening(0, 900, me.signal); game.day = morning(); sitting();
}

// ---------- home: Ed, and a sign for every word he has been read. Tap one and he does it again ----------
let shelf = 0; // which part of a long shelf is on screen
function home() {
  const me = enter('home'), words = found(game.state).reverse(); // the newest ones first
  settle();
  if (heart) {
    heart.hidden = false;
    me.tap(heart, () => familyStart(home));
  }
  trailButton(me,home);
  practice(me, home);
  $('#book').classList.toggle('none', !Object.keys(game.state.read).length); me.refit = home;
  const cols = Math.max(2, Math.min(7, Math.floor((stage.W - 16) / 126))), size = cols * 2, last = Math.max(0, Math.ceil(words.length / size) - 1), at = Math.min(shelf, last), l = $('#left'), r = $('#right');
  l.hidden = r.hidden = last === 0; l.disabled = at === 0; r.disabled = at === last; const turn = (d) => { sound.fx('whoosh'); shelf = at + d; home(); }; me.tap(l, () => turn(-1)); me.tap(r, () => turn(1));
  words.slice(at * size, (at + 1) * size).forEach((id, i, row) => {
    const line = Math.floor(i / cols), n = Math.min(cols, row.length - line * cols), t = stage.put(`<rect class="card" x="-57" y="-36" width="114" height="72" rx="14" fill="#FFF6DC" stroke="${INK}" stroke-width="3.400"/>${print(id, 0, 15, id.length > 4 ? 38 : 45)}${isStar(game.state, id) ? `<g transform="translate(47 -28) scale(.75)">${STAR}</g>` : ''}`,
      { x: ((i % cols) - (n - 1) / 2) * 126, y: (row.length <= cols ? 118 : 80) + line * 82, s: 0 }, 'under'); t.el.classList.add('sign'); t.to({ s: 1 }, 220 + i * 40, ease.back); sound.prepare(...sound.banksFor(`s-${id}`));
    me.tap(t, async () => { if (me.busy) return; me.busy = true; me.turn(); sound.fx('tap'); t.to({ s: 1.12 }, 120, ease.back); await me.say(`w-${id}`); await perform(me, id); t.to({ s: 1 }, 160); me.busy = false; me.nudge?.(); }, { label: id });
  });
  me.tap(ed, () => { if (me.busy) return; me.turn(); sound.fx('hop'); me.say('ed-hi'); ed.all.to({ y: -26 }, 160, ease.out).then(() => ed.all.to({ y: 0 }, 200, ease.in)); me.nudge?.(); }, { label: 'Ed' });
  me.again = () => me.say('go'); me.say('go'); me.orange().then(() => { shelf = 0; sitting(); });
}

// ---------- the page for grown-ups ----------
function about(back) {
  const me = enter('about'), reset = $('#reset'), undo = $('#undo'); let sure = false, last = 0; $('#about').scrollTop = 0; sound.prepare('abc');
  const count = () => { const n = game.state.abc.on.length, able = ORDER.filter((w) => readable(game.state, w)).length; $('#counted').textContent = `${n} ${n === 1 ? 'letter is' : 'letters are'} on, which makes ${able} ${able === 1 ? 'word' : 'words'}. ${found(game.state).length} practiced so far, including words completed with help.`; };
  const tools = () => { sure = false; reset.textContent = 'Start over'; reset.disabled = !found(game.state).length; undo.hidden = !game.old; count(); };
  const row = (host, each) => { host.replaceChildren(...ALPHABET.map((l) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; each(b, l); return b; })); };
  row($('#letters'), (b, l) => { const show = () => { const on = game.state.abc.on.includes(l); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `Letter ${l}`); }; show(); me.tap(b, () => { sound.fx('tap'); game.state = toggle(game.state, l, Date.now()); save(); show(); count(); }); });
  row($('#sounds'), (b, l) => { b.setAttribute('aria-label', `Hear ${l}`); me.tap(b, async () => { const turn = me.turn(); for (const x of $('#sounds').children) x.classList.toggle('on', x === b); await turn.say(`a-${l}`, 0.25, `snd-${l}`, 0.25, `like-${l}`); b.classList.remove('on'); }); });
  tools(); $('#kept').textContent = game.account ? 'The words are saved with your Claude account, so they follow you to another phone or tablet.' : 'The words are saved on this device only.'; me.tap($('#close'), () => { sound.fx('tap'); back(); });
  me.tap(reset, () => {
    const hasty = performance.now() - last < 1200; last = performance.now(); if (!sure) { sure = true; reset.textContent = 'Tap again to erase the words'; return; } if (hasty) return; // a hasty second tap is a child drumming, not a grown-up who is sure
    const [now, before] = startOver(game.state, game.old, Date.now()); game.state = now; keepOld(before); save(); game.day = null; back = title; tools();
  });
  me.tap(undo, () => { sound.fx('tap'); game.state = bringBack(game.state, game.old, Date.now()); keepOld(null); save(); game.day = null; back = title; tools(); });
}
{ // it opens when it is held for a second, so small fingers don't end up there
  const b = $('#grown'); let timer; const off = () => { clearTimeout(timer); b.classList.remove('down'); }, show = () => { off(); about(document.body.dataset.scene === 'home' ? home : title); };
  b.addEventListener('pointerdown', () => { b.classList.add('down'); timer = setTimeout(show, 900); }); for (const kind of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(kind, off); b.addEventListener('click', (e) => { if (e.detail === 0) show(); });
}

// ---------- the title ----------
// The normal URL still opens the regular game. The family link is just a shortcut.
const heart = $('#family');
let firstTrail = new URLSearchParams(location.search).has('trail');
let ready = false, firstVisit = new URLSearchParams(location.search).has('family');
if (firstVisit) document.body.dataset.family = 'visit';
function familyStart(back = title) {
  firstVisit = false;
  delete document.body.dataset.family;
  sound.unlock();
  visit(back);
}
function title(opening = false) {
  const me = enter('start'), known = found(game.state).length > 0, play = $('#play'); settle(); stage.moveIn(-152); play.disabled = !ready; play.classList.toggle('ready', ready);
  if (ready && !firstVisit) trailButton(me,()=>{ firstTrail=false; title(); });
  $('#title p').textContent = firstTrail && !firstVisit ? 'Ed’s Trail' : firstVisit ? 'Where’s Mommy?' : 'You read it. Ed does it.';
  if (heart) heart.hidden = !ready || firstVisit;
  play.setAttribute('aria-label', firstVisit ? 'Play Where’s Mommy?' : 'Play');
  if (firstVisit) {
    peek(stage, ed, me);
    const sign = stage.put(`<rect x="-89" y="-55" width="178" height="108" rx="20" fill="#FFF6DC" stroke="${INK}" stroke-width="4"/>${print('dad',0,24,78)}`, {y:102}, 'under');
    if (ready) {
      sign.el.classList.add('tapme');
      me.tap(sign, () => familyStart(), { label: 'Read dad with Ed', ready: nap(0) });
    }
    me.tap(play, () => familyStart(), { ready: nap(0) });
    return;
  }
  if(firstTrail){
    heart.hidden=true;
    play.setAttribute('aria-label', 'Play Ed’s Trail');
    me.tap(play,()=>{ firstTrail=false; openTrail(()=>title()); }, {ready:nap(0)});
    return;
  }
  if (heart && ready) me.tap(heart, () => familyStart(), { ready: nap(opening ? 0 : 300) });
  if (known) ed.face('joy'); else { ed.root.set({ o: 0 }); me.after(() => ed.reset()); const egg = stage.put(ART.egg, { x: 0, y: 14, s: 1.45 }, 'cast'); me.after(() => egg.el.remove()); (async () => { for (;;) { await me.wait(2200); for (const r of [7, -7, 5, -5, 0]) await egg.to({ r }, 90, ease.both, me.signal); } })(); }
  me.tap(play, () => { sound.unlock(); sound.fx('right'); if (known) wakeUp(); else hatch(); }, { ready: nap(opening ? 0 : 300) });
}

press($('#home'), () => { sound.fx('tap'); if(exitTrail())return; if (found(game.state).length) home(); else title(); });
press($('#book'), () => { sound.fx('tap'); book(home); });
press($('#again'), () => game.scene?.now?.again?.());
let away = false; // another app is in front, or the phone is locked
function returned() { away = false; sound.wake(); if (document.body.dataset.scene !== 'start') sound.unlock(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { away = true; sound.pause(); } else returned(); });
for (const kind of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(kind, () => { if (away) returned(); sound.unlock(); }, true); // a touch means somebody is back, even if the phone forgot to say so
addEventListener('contextmenu', (e) => { if (!e.target.closest?.('#about')) e.preventDefault(); });

// ---------- opening: fetch what the first minute needs, with the play button filling up as it comes ----------
async function start(kept) {
  stage.add(ed); const known = recall(kept), linked = link().catch(() => {}); window.claude?.hot?.snapshot?.(() => ({ state: game.state })); title(true);
  const need = ['mo', 'abc', 'words', 'w-h', 'family', 'sounds', 'w-o', 'play', 'trail'], all = need.length + 2; let have = 0; const got = () => { have += 1; $('#play').style.setProperty('--loaded', Math.round((have / all) * 100)); };
  await surely(sound.loadIndex); got(); const fonts = Promise.all([document.fonts.load('700 84px Andika', 'abc'), document.fonts.load('78px "Lilita One"', 'Ed')]).catch(() => {});
  await Promise.all([...need.map((n) => surely(() => sound.fetchBank(n)).then(got)), Promise.race([fonts, nap(4000)]).then(got), known ? null : Promise.race([linked, nap(3000)])]);
  sound.prepare('mo', 'abc', 'words', 'family'); ready = true; if (document.body.dataset.scene === 'start') title(true);
  await nap(3000); for (const n of sound.banks()) await surely(() => sound.fetchBank(n)); // the rest, so the game goes on if the connection drops, as in a car
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
