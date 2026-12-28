// What all the screens share: what is remembered, touch, the voices, the stage with Ed on it, and leaving one screen for another.
import { fresh, merge, revive } from './brain.js';
import { Dino } from './ed.js';
import { NAME } from './lines.js';
import { beat } from './move.js';
import { ACTS, Show } from './acts.js';
import { family } from './family.js';
import { PAGE_ACTS } from './pages.js';
import * as sound from './sound.js';
import { Stage } from './stage.js';

export const $ = (s) => document.querySelector(s);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const never = new Promise(() => {});
export const nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const any = (list) => list[Math.floor(Math.random() * list.length)];
/** Something to wait for, that happens when `open()` is called. */
export const gate = () => { let open; const g = new Promise((r) => { open = r; }); g.open = open; return g; };
/** Keeps trying, so a dropped connection only means a wait. */
export async function surely(get) { for (let wait = 700; ; wait = Math.min(6000, wait * 1.7)) { try { return await get(); } catch { await nap(wait); } } }

/** The game as it stands. `day` is this sitting, `old` the game from before the last "Start over". */
export const game = { state: fresh(), old: null, account: null, day: null, scene: null };
export const stage = new Stage($('#back'), $('#world')), ed = new Dino({ face: 'calm' });
stage.still = calm; stage.onfit = () => game.scene?.refit?.();

// ---------- what is remembered: on this device at once, and in the owner's Claude account, so a new phone or a cleared browser doesn't lose it ----------
const KEY = 'ed-did-it', OLD = `${KEY}-old`;
let unsent = false, sending = false;
const stored = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const store = (key, what) => { try { localStorage.setItem(key, JSON.stringify(what)); } catch { /* private window: the account's copy will have to do */ } };
/** Saves on this device. The game may be open twice, so first it picks up whatever the other one has. */
function keep() { game.state = merge(game.state, revive(stored(KEY))); store(KEY, game.state); }
export const save = () => { keep(); unsent = true; send(); };
export const keepOld = (old) => { game.old = old; store(OLD, old); };
/** Runs `fn` again after 2 seconds, the next time after 4, and so on up to a minute. `reset()` goes back to 2. */
function patiently(fn) { let ms = 2000, timer; const later = () => { clearTimeout(timer); timer = setTimeout(fn, ms); ms = Math.min(60000, ms * 2); }; later.reset = () => { ms = 2000; }; return later; }
const sendLater = patiently(() => send());
async function send() { // one at a time; anything that happens meanwhile goes in the next one
  if (!game.account || sending || !unsent) return;
  sending = true; unsent = false; let ok = true;
  try { await game.account.set(game.state); } catch (e) { ok = false; unsent = true; if (e?.code === 'invalid_argument') game.account = null; } // refused for good, so this is somebody else's page: here, only the device remembers
  sending = false; if (ok) { sendLater.reset(); send(); } else sendLater();
}
/** Brings back what this device remembers. False if that is nothing. */
export function recall(kept) { const saved = stored(KEY) ?? kept?.state, before = stored(OLD); game.state = revive(saved); game.old = before && revive(before); return Boolean(saved); }
/** Links up with the account's copy, if this page has one, and stays linked. Resolves at its first answer, which may never come. */
export async function link() {
  const db = await window.claude?.use?.('db'); if (!db) return;
  const doc = db.doc('game/player');
  await new Promise((answered) => {
    const listen = () => doc.onSnapshot((snap) => {
      const theirs = snap.exists ? revive(snap.data()) : fresh(), joined = merge(game.state, theirs), news = joined !== game.state;
      game.state = joined; again.reset(); if (news) keep();
      if (!game.account && !snap.metadata.fromCache) { game.account = doc; unsent = JSON.stringify(revive(game.state)) !== JSON.stringify(theirs); send(); }
      answered();
    }, () => { game.account = null; answered(); again(); }), again = patiently(listen); // cut off: link up again in a while
    listen();
  });
}

// ---------- touch: a small child presses slowly and slides, so a press counts if the finger lifts anywhere near, and also taps again and again,
// so a press that begins before `ready` does nothing: it was meant for the last screen, or for a question not heard yet ----------
export function press(el, fn, { signal, ready } = {}) {
  let id = null, open = !ready; const opt = { signal }; ready?.then(() => { open = true; });
  const up = () => { id = null; el.classList.remove('down'); };
  el.addEventListener('pointerdown', (e) => { if (e.button || !open || el.disabled) return; id = e.pointerId; el.classList.add('down'); try { el.releasePointerCapture?.(e.pointerId); } catch { /* it had none */ } }, opt); // the newest finger counts, in case the phone lost track of the last one
  addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return; up();
    const r = el.getBoundingClientRect(), slop = 26; if (e.clientX > r.left - slop && e.clientX < r.right + slop && e.clientY > r.top - slop && e.clientY < r.bottom + slop) fn(e);
  }, opt);
  addEventListener('pointercancel', (e) => { if (e.pointerId === id) up(); }, opt);
  el.addEventListener('click', (e) => { if (e.detail === 0 && open && !el.disabled) fn(e); }, opt); // keyboard and screen readers
  el.addEventListener('keydown', (e) => { if (open && el.namespaceURI?.endsWith('svg') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(e); } }, opt);
  signal?.addEventListener('abort', up);
}

// ---------- the voices ----------
const clip = (k) => (typeof k === 'number' || sound.has(k) ? k : `l-${k}`); // a key from lines.js, any other recording, or a pause in seconds
/** The line with his name in it, or the one without. */
export const named = (key) => (NAME && sound.has(`l-${key}-name`) ? `${key}-name` : key);
let edTalks = false, edWas = 'happy', mouth = null; // `mouth`: another Mo than the one in the cart, if there is one
export const speaker = (mole) => { stage.mo.mouth('shut'); mouth?.mouth('shut'); mouth = mole; };
beat(() => {
  const v = sound.loudness(), lips = v < 0.1 ? 'shut' : v < 0.42 ? 'open' : 'wide';
  if (edTalks) { const f = v > 0.14 ? 'talk' : edWas; if (ed.now !== f) ed.face(f); (mouth ?? stage.mo).mouth('shut'); } else (mouth ?? stage.mo).mouth(lips);
});
function edStops() { if (edTalks) { edTalks = false; if (ed.now === 'talk') ed.face(edWas); } }

// ---------- scenes: leaving one stops everything it was waiting for ----------
const goButton = $('#go');
export function enter(name) {
  game.scene?.end(); sound.hush(); edStops(); stage.noHand(); speaker(null);
  for (const b of [goButton, $('#left'), $('#right')]) b.hidden = true; goButton.classList.remove('ready', 'small');
  const off = new AbortController(), timers = new Set(), ends = [], settled = nap(400); let turns = 0;
  const gone = () => off.signal.aborted;
  const me = game.scene = {
    signal: off.signal, now: null, busy: false, nudge: null, again: null, get gone() { return gone(); },
    end() { if (gone()) return; off.abort(); timers.forEach(clearTimeout); turns++; for (const f of ends) f(); },
    /** Something to tidy up when this scene is left. */
    after: (fn) => { ends.push(fn); },
    tap(what, fn, { ready = settled, label } = {}) {
      const el = what.el ?? what; if (label) { el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', label); }
      press(el, fn, { signal: off.signal, ready });
    },
    /** Says these recordings one after another. Never resolves if something cuts it off. */
    say(...keys) {
      if (gone()) return never; edStops(); const ids = keys.map(clip), voices = ids.filter((k) => typeof k !== 'number');
      return sound.say(ids, 0, (i) => { edStops(); if (voices[i].startsWith('ed-')) { edWas = ed.now === 'talk' ? edWas : ed.now; edTalks = true; } }).then((v) => { edStops(); return gone() ? never : v; });
    },
    wait: (ms) => (gone() ? never : new Promise((r) => { timers.add(setTimeout(r, ms)); })),
    live: (p) => new Promise((r) => { p.then((v) => { if (!gone()) r(v); }); }),
    /** A turn is one question, or one answer to what somebody did. A new turn ends the one before: whatever that was still going to say, wait for or
     *  point at never happens. So nothing old can talk over something new. `turn.again` is what the "hear it again" button does. */
    turn() {
      stage.noHand(); const mine = ++turns, on = () => mine === turns && !gone(), live = (p) => new Promise((r) => { p.then((v) => { if (on()) r(v); }); });
      const t = me.now = { again: null, live, say: (...keys) => (on() ? live(me.say(...keys)) : never), wait: (ms) => live(me.wait(ms)),
        /** If nobody does anything, helps again after 7, 11 and 18 seconds, then lets it be. */
        async remind(fn, first = 7) { for (const [i, s] of [first, 11, 18].entries()) { await t.wait(s * 1000); await live(Promise.resolve(fn(i))); } },
        /** The hand taps on a spot a few times. */
        async point(x, y, times = 3) {
          const h = stage.hand(x + 6, y + 26), go = (to, ms) => live(h.to(to, ms, undefined, off.signal)); await go({ o: 1, y: y + 14 }, 260);
          for (let i = 0; i < times; i++) { await go({ y: y + 2, s: 1 }, 190); await go({ y: y + 18, s: 1.1 }, 260); } await go({ o: 0 }, 260);
        } };
      return t;
    },
    /** Shows the orange button and waits for it. */
    async orange({ small = false, quiet = false } = {}) {
      goButton.hidden = false; goButton.classList.toggle('small', small); goButton.classList.toggle('ready', !quiet); const pressed = gate(); me.tap(goButton, pressed.open, { ready: nap(300) });
      me.nudge = () => { const t = me.turn(); t.again = me.again; if (!quiet) t.remind(() => { const r = goButton.getBoundingClientRect(), { x, y } = stage.where({ clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.55 }); t.point(x, y); return t.say('orange'); }); };
      me.nudge(); await pressed; me.nudge = null; me.turn(); sound.fx('tap'); goButton.hidden = true; goButton.classList.remove('ready', 'small');
    },
  };
  document.body.dataset.scene = name; return me;
}
export const clear = () => stage.clear('under', 'high', 'deep', 'top', 'near');

/** Ed does what the word, or the page, says, while Mo tells about it. */
const LAG = { gab: 2600, had: 900, hid: 1500, six: 300, ten: 300 };
export async function perform(me, id, { page = false, quiet = false, visit = null } = {}) {
  if (id === 'dad' && !page && sound.has('dad-hi')) {
    const s = new Show(stage, ed, { signal: me.signal, fx: sound.fx, still: calm });
    me.after(() => { if (!s.over) s.end(true); });
    const parents = await family(s, me, speaker, visit);
    if (visit) return parents;
    await s.end();
    return;
  }
  let telling = !quiet; const told = quiet ? Promise.resolve() : me.wait(page ? 0 : LAG[id] ?? 450).then(() => me.say(page ? `p-${id}` : `s-${id}`)).then(() => { telling = false; });
  const eds = (mood) => { if (!telling || (id === 'gab' && mood === 'gab')) sound.blip(`ed-${mood}`); }; // Ed doesn't talk over Mo
  const s = new Show(stage, ed, { signal: me.signal, fx: sound.fx, still: calm, talk: async (m) => { if (typeof m !== 'number') return eds(m); await told; return me.say(`n-${m}`); } });
  me.after(() => { if (!s.over) s.end(true); }); stage.layer.cast.append(ed.el);
  await Promise.all([(page ? PAGE_ACTS : ACTS)[id](s), told]); await s.end();
}
/** Ed does it again whenever he, or something else in `more`, is tapped. */
export function encore(me, id, more = [], options = {}) {
  const again = async () => { if (me.busy) return; me.busy = true; me.turn(); await perform(me, id, options); me.busy = false; me.nudge?.(); }; me.again = again;
  for (const t of [ed, ...more]) { t.el.classList.add('tapme'); me.tap(t, again, { label: 'Ed does it again' }); }
}
