// Decides what comes next: which word, how much help, which letters to dig for, which pictures to choose from, and when a new letter is due.
// Pure logic, no screen and no sound, so it can be tested on its own (brain.test.js).
import { ALPHABET, ORDER, PAGES, WORDS, lettersIn, soundOf } from './words.js';

export const FIRST = [...'abcdefgh']; // the letters a new game starts with; a grown-up can change them
export const OWN = 2;   // from here on he reads the word by himself, and the cart is only there if he wants help
export const STAR = 4;  // read by himself, first try, about twice
const TOP = 5, SURE = 3; // SURE: a letter found this often in a row or so
const SITTING = 3;      // word turns, with a shorter finish after a tough stretch
const copy = (x) => JSON.parse(JSON.stringify(x));

// Letters that look or sound alike. They only share a screen once the one being asked for is getting solid. C and K never do: they make the same sound.
const ALIKE = ['bd', 'bp', 'dp', 'dq', 'pq', 'gq', 'gj', 'ag', 'ad', 'mn', 'hn', 'un', 'il', 'ij', 'ft', 'lt', 'vw', 'vy', 'uv', 'co', 'ce', 'ao', 'ae', 'ei', 'ou', 'au', 'bh', 'fv', 'sz', 'gc', 'dt', 'xz', 'kx', 'rn'];
export const alike = (a, b) => ALIKE.includes(a + b) || ALIKE.includes(b + a);
export const sameSound = (a, b) => a !== b && 'ckq'.includes(a) && 'ckq'.includes(b);
// Pictures that could both be right.
const CLASH = ['big dad', 'big mom', 'dad mom', 'hop jump', 'hop jig', 'jump jig', 'run quick', 'run jump', 'cab van', 'cab bus', 'van bus', 'truck van', 'truck bus', 'cab truck', 'cap hat', 'cap wig', 'hat wig', 'red mad', 'red hot', 'mad hot', 'wet swim', 'wet sad', 'sad beg',
  'sad mad', 'dab jig', 'spin jig', 'hen duck', 'hen egg', 'duck quack', 'duck egg', 'did win', 'did yes', 'win yes', 'fell mud', 'log dog', 'dig mud', 'hug sad', 'hug dad', 'hug mom', 'kiss mom', 'fed yum', 'fed had', 'had yum', 'fed jam', 'jam yum', 'bib jam', 'bib fed', 'bib yum', 'six had', 'six beg', 'beg had', 'box bag', 'hid bag', 'hid box', 'lid can',
  'fox dog', 'fox cat', 'kick kid', 'leg kick', 'leg jig', 'hop flip', 'gab quack', 'milk fed', 'milk yum', 'pop kick', 'buzz ten', 'can jam', 'add box'].map((p) => p.split(' '));
export const clash = (a, b) => CLASH.some((p) => p.includes(a) && p.includes(b)) || (a === 'Ed' && !WORDS[b].it) || (b === 'Ed' && !WORDS[a].it);

/** A new game. `begun` is when it was started over, or 0 for a first game. */
export const fresh = (begun = 0) => ({ v: 1, begun, step: 0, abc: { at: 0, on: [...FIRST] }, got: {}, dug: {}, read: {}, due: [], recent: [], talk: 0, visits: 0, last: null });
/** A new sitting: from Ed waking up until he goes to bed. */
export const morning = () => ({ words: [], fresh: 0, talked: false, signed: false, listened: null, sign: null, popped: 0, paged: false, lettered: false });

/** A saved game, repaired if anything is missing, so an old save never breaks a new version. */
export function revive(saved) {
  const s = fresh(); if (!saved || typeof saved !== 'object') return s;
  const num = (v, top = Infinity) => Math.max(0, Math.min(top, Number(v) || 0)), level = (x) => ({ s: num(x.s, TOP), at: num(x.at) });
  for (const w of ORDER) if (saved.got?.[w]) s.got[w] = level(saved.got[w]);
  for (const l of ALPHABET) if (saved.dug?.[l]) s.dug[l] = level(saved.dug[l]);
  for (const { id } of PAGES) if (saved.read?.[id]) s.read[id] = num(saved.read[id]);
  s.begun = num(saved.begun); s.step = num(saved.step); s.talk = num(saved.talk, 99); s.visits = num(saved.visits); s.last = ORDER.includes(saved.last) ? saved.last : null;
  const on = Array.isArray(saved.abc?.on) ? ALPHABET.filter((l) => saved.abc.on.includes(l)) : FIRST; s.abc = { at: num(saved.abc?.at), on: on.length ? on : [...FIRST] };
  s.due = Array.isArray(saved.due) ? saved.due.filter((d) => s.got[d?.id]).map((d) => ({ id: d.id, at: num(d.at) })) : [];
  s.recent = Array.isArray(saved.recent) ? saved.recent.filter((r) => r === 0 || r === 1).slice(-4) : [];
  return s;
}
/** Joins two saved copies of the game, this phone's and the account's. The one that began later wins outright, so starting over sticks.
 *  Otherwise the longer game wins and picks up whatever only the other one has. The letters a grown-up chose last count. */
export function merge(a, b) {
  const game = joined(a, b), abc = a.abc.at > b.abc.at ? a.abc : b.abc.at > a.abc.at ? b.abc : game.abc;
  return abc.at === game.abc.at && abc.on.join() === game.abc.on.join() ? game : { ...game, abc };
}
function joined(a, b) {
  if (a.begun !== b.begun) return a.begun > b.begun ? a : b;
  const [main, other] = b.step > a.step ? [b, a] : [a, b], extra = ['got', 'dug', 'read'].flatMap((k) => Object.keys(other[k]).filter((x) => !main[k][x]).map((x) => [k, x]));
  if (!extra.length) return main;
  const n = copy(main); for (const [k, x] of extra) n[k][x] = k === 'read' ? other[k][x] : { s: other[k][x].s, at: Math.min(other[k][x].at, main.step) };
  return n;
}
const together = (a, b) => merge({ ...a, begun: 0 }, { ...b, begun: 0 });
/** Starting over: a new game with the same letters switched on, and the old one to put by in case it was a mistake. */
export const startOver = (s, kept, time) => [{ ...fresh(time), abc: s.abc }, kept ? together(s, kept) : s];
export const bringBack = (s, kept, time) => ({ ...together(s, kept), begun: time });
/** A grown-up switches a letter on or off. The last one stays on. */
export function toggle(s, letter, time) {
  const on = s.abc.on.includes(letter) ? s.abc.on.filter((l) => l !== letter) : ALPHABET.filter((l) => l === letter || s.abc.on.includes(l));
  return on.length ? { ...s, abc: { at: time, on } } : s;
}

export const readable = (s, w) => lettersIn(w).every((l) => s.abc.on.includes(l));
export const found = (s) => ORDER.filter((w) => s.got[w]);
export const waiting = (s) => ORDER.filter((w) => !s.got[w] && readable(s, w));
export const isStar = (s, w) => (s.got[w]?.s ?? 0) >= STAR;
/** The pages whose words have all come up, in order. */
export const pages = (s) => PAGES.filter((p) => p.words.every(({ id }) => (WORDS[id] ? s.got[id] : lettersIn(id).every((l) => s.abc.on.includes(l)))));
/** The next letter, once every word there is with these letters has come up and most are read without help. */
export function ripe(s) {
  const next = ALPHABET.find((l) => !s.abc.on.includes(l)), have = found(s).filter((w) => readable(s, w));
  return next && have.length > 3 && !waiting(s).length && have.filter((w) => s.got[w].s > OWN).length >= have.length * 0.7 ? next : null;
}

const shuffle = (list, rng) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const shaky = (s) => s.recent.filter((r) => r === 0).length >= 2;
/** How close two words are: how many sounds they share, in the same place. */
const kin = (a, b) => { const x = WORDS[a].units, y = WORDS[b].units; return x.length === y.length ? x.filter((u, i) => soundOf(u) === soundOf(y[i])).length / x.length : 0; };
const oneApart = (a, b) => { if (!a || !b) return false; const x = WORDS[a].units, y = WORDS[b].units; if (Math.abs(x.length - y.length) === 1) { const [s, l] = x.length < y.length ? [x, y] : [y, x]; return s.every((u, i) => soundOf(u) === soundOf(l[i + 1])); } return x.length === y.length && x.filter((u, i) => soundOf(u) !== soundOf(y[i])).length === 1; };

/** `count` pictures, or signs, to choose from, the right one included. Easy ones are nothing alike; `tricky` ones differ by a letter. */
export function choices(s, id, count, { tricky = false, print = false, rng = Math.random } = {}) {
  const fits = (w) => w !== id && (print || !clash(w, id)), have = shuffle(found(s).filter(fits), rng), more = shuffle(waiting(s).filter(fits), rng), any = print ? [] : shuffle(ORDER.filter((w) => fits(w) && WORDS[w].talk && !readable(s, w)), rng);
  const close = (w) => kin(w, id), far = (w) => close(w) === 0 && soundOf(WORDS[w].units[0]) !== soundOf(WORDS[id].units[0]);
  const list = tricky ? [...have, ...more].sort((a, b) => close(b) - close(a)) : [...have.filter(far), ...more.filter((w) => WORDS[w].it && far(w)), ...any.filter(far), ...have, ...more, ...any], out = [];
  for (const w of list) if (out.length < count - 1 && !out.includes(w) && (print || out.every((o) => !clash(o, w)))) out.push(w);
  return shuffle([id, ...out], rng);
}
/** Stones to dig up, one of them the right letter. */
export function stones(s, letter, { rng = Math.random } = {}) {
  const known = s.dug[letter]?.s ?? 0, count = known < 2 ? 3 : 4, on = shuffle(s.abc.on.filter((l) => l !== letter && !sameSound(l, letter)), rng);
  const easy = on.filter((l) => !alike(l, letter)), hard = on.filter((l) => alike(l, letter)), list = [...(known >= SURE ? hard.slice(0, 1) : []), ...easy, ...(known >= SURE ? hard : [])];
  return shuffle([letter, ...list.slice(0, count - 1)], rng);
}

/** One word: how much help he gets, and the letter he digs up to finish it. */
export function wordStep(s, id, day = morning(), { rng = Math.random } = {}) {
  const level = s.got[id]?.s ?? 0, own = level >= OWN, units = WORDS[id].units, before = day.words.at(-1), dug = (u) => s.dug[soundOf(u)];
  let dig = -1; const unmet = units.findIndex((u) => u !== 'ck' && !dug(u));
  if (id === 'Ed' && !s.got.Ed) dig = -1; // his very first word is given to him whole
  else if (unmet >= 0) dig = unmet;
  else if (!own) {
    const single = units.map((u, i) => i).filter((i) => units[i].length === 1), swapped = before && WORDS[before].units.length === units.length ? single.filter((i) => soundOf(units[i]) !== soundOf(WORDS[before].units[i])) : [];
    dig = swapped.length === 1 ? swapped[0] : [...single].sort((a, b) => dug(units[a]).s - dug(units[b]).s || dug(units[a]).at - dug(units[b]).at)[0];
  }
  const letter = dig < 0 ? null : soundOf(units[dig]), trace = letter !== null && !s.dug[letter];
  return { kind: 'word', id, own, show: found(s).length < 2 && !s.got[id], dig, letter, trace, stones: letter && !trace ? stones(s, letter, { rng }) : [], options: choices(s, id, own ? 3 : 2, { tricky: level > OWN, rng }) };
}

function pickWord(s, day) {
  const unused = w => w !== day.preview && w !== day.sign && w !== day.listened;
  const reviews = found(s).filter(w => readable(s, w) && !day.words.includes(w));
  const other = reviews.filter(unused), available = waiting(s);
  const have = other.length || available.length ? other : reviews;
  const open = available.some(unused) ? available.filter(unused) : available, last = day.words.at(-1) ?? s.last, n = day.words.length;
  const first = s.visits === 0, limit = first ? 3 : shaky(s) ? 1 : 2, wantNew = open.length && day.fresh < limit && (first || have.length < 3 || n % 2 === 1 || n === 2 || !have.length);
  if (wantNew) {
    const unmet = open.find((w) => lettersIn(w).some((l) => l > 'h' && !s.dug[l])); if (unmet && !day.fresh) return unmet; // a letter that has just been switched on comes up right away
    return open.slice(0, 3).find((w) => oneApart(last, w)) ?? open[0];
  }
  const due = s.due.filter((d) => d.at <= s.step && have.includes(d.id)).sort((a, b) => a.at - b.at)[0]; if (due) return due.id;
  if (have.length) return [...have].sort((a, b) => Math.min(s.got[a].s, STAR) - Math.min(s.got[b].s, STAR) || s.got[a].at - s.got[b].at)[0];
  return open[0] ?? null; // end early if a custom alphabet has no other readable word
}

/** Take turns between listening, building, reading, and the book.
 * The route varies by completed sitting, even after a reload. */
export function next(s, day, { rng = Math.random } = {}) {
  if (!s.got.Ed && readable(s, 'Ed')) return wordStep(s, 'Ed', day, { rng });
  const first = s.visits === 0, n = day.words.length, route = s.visits % 3;
  const long = !first && shaky(s) ? 2 : SITTING;
  // Leave a game between every two readings. Alternate which skill comes first.
  const listenAt = s.visits % 2 ? 1 : 2, signAt = 3 - listenAt;
  if (!first && n === 0 && !day.lettered) { const letter = ripe(s); if (letter) return { kind: 'letter', id: letter }; }
  if (!first && !day.talked && n === listenAt && n < long) return talkStep(s, { rng, skip: day });
  if (!first && !day.signed && n === signAt && n < long) {
    const step = signStep(s, day, { rng });
    if (step && route !== 0) {
      // Both cookies have familiar words. Pick a distractor at the right
      // difficulty first, falling back to a different word from the shelf.
      const other = step.options.find(w => w !== step.id && s.got[w]) ??
        shuffle(found(s).filter(w => readable(s,w) && w !== step.id), rng)[0];
      if (other) return { ...step, options: shuffle([step.id,other], rng), cookies: true };
    }
    if (step) return step;
  }
  const id = n >= long || (first && !waiting(s).length) ? null : pickWord(s, day);
  if (!id) {
    const open = pages(s).filter(p => p.words.every(({ id }) => readable(s, id)) && (!s.read[p.id] || (!shaky(s) && s.visits % 2)));
    if (!day.paged && open.length) return { kind: 'page', id: [...open].sort((a, b) => (s.read[a.id] ?? 0) - (s.read[b.id] ?? 0))[0].id };
    return { kind: 'night' };
  }
  const step = wordStep(s, id, day, { rng });
  // New words always get the uninterrupted blend. A sound-by-sound build is
  // guided review and can't stand in for an independent read or earn a star.
  if (s.got[id] && !step.own && canBuild(s, id) && day.popped < 2 && !day.justPopped) {
    return { kind: 'word', id, own: false, balloons: true };
  }
  return step;
}

export function canBuild(s, id) {
  return readable(s, id) && WORDS[id].units.every(u => u.length === 1 &&
    s.abc.on.some(l => l !== soundOf(u) && !sameSound(l, soundOf(u)) && !alike(l, soundOf(u))));
}

/** Mole Talk: Mo says a word in slow motion. First "be… d", which is the easiest to hear, then "b… ed", then every sound by itself. */
export function talkStep(s, { rng = Math.random, skip = morning() } = {}) {
  // Rotate disjoint sets without adding history to the phone save.
  const pool = ORDER.filter(w => WORDS[w].talk).filter((w, i) => i % 3 === s.visits % 3 && !skip.words.includes(w) && w !== skip.sign && w !== skip.preview);
  const id = shuffle(pool, rng)[0], level = s.talk < 5 ? 0 : s.talk < 12 ? 1 : 2;
  const others = shuffle(ORDER.filter((w) => WORDS[w].talk && w !== id && !clash(w, id) && (s.talk < 3 ? kin(w, id) === 0 : true)), rng), out = [];
  for (const w of others) if (out.length < (s.talk < 3 ? 1 : 2) && out.every((o) => !clash(o, w))) out.push(w);
  return { kind: 'talk', id, level, options: shuffle([id, ...out], rng) };
}
/** Signs: he hears a word and finds it in print. */
function signStep(s, day, { rng }) {
  const pool = found(s).filter((w) => readable(s, w) && !day.words.includes(w) && w !== day.listened && w !== day.preview).sort((a, b) => s.got[a].s - s.got[b].s || s.got[a].at - s.got[b].at), id = pool[0]; if (!id) return null;
  const level = s.got[id].s, options = choices(s, id, level > 1 ? 3 : 2, { tricky: level > 0, print: true, rng }).filter(w => readable(s, w)); return options.length > 1 ? { kind: 'signs', id, options } : null;
}

const clamp = (v) => Math.max(0, Math.min(TOP, v));
/** Records how it went. `wrong` lists what was tapped by mistake before the right one. `helped` means he slid the cart, or the game had to show him:
 *  that is no mistake, but only words he reads by himself earn a star. */
export function record(s, { kind, id, wrong = [], helped = false, missedSound = false, time = 0 }) {
  const n = copy(s), clean = !wrong.length && !missedSound; n.step += 1;
  if (kind === 'word' || kind === 'signs') {
    const was = n.got[id]?.s ?? 0, isNew = !n.got[id], cap = kind === 'signs' ? STAR - 1 : TOP;
    const now = missedSound ? was : !clean ? was - 1 : isNew ? 1 : helped ? Math.max(was, Math.min(OWN, was + 1)) : Math.max(was, Math.min(cap, was + 1));
    n.got[id] = { s: clamp(now), at: n.step }; n.last = id; n.due = n.due.filter((d) => d.id !== id); if (kind === 'word') n.recent = [...n.recent, clean ? 1 : 0].slice(-4);
    if (isNew || !clean) n.due.push({ id, at: n.step + 2 });
    for (const w of wrong) if (n.got[w] && !n.due.some((d) => d.id === w)) n.due.push({ id: w, at: n.step + 3 });
  } else if (kind === 'dig') n.dug[id] = { s: clamp((n.dug[id]?.s ?? 0) + (clean && !helped ? 1 : clean ? 0 : -1)), at: n.step };
  else if (kind === 'trace') n.dug[id] = { s: Math.max(1, n.dug[id]?.s ?? 0), at: n.step };
  else if (kind === 'letter') { n.dug[id] = { s: Math.max(1, n.dug[id]?.s ?? 0), at: n.step }; if (!n.abc.on.includes(id)) n.abc = { at: time, on: ALPHABET.filter((l) => l === id || n.abc.on.includes(l)) }; }
  else if (kind === 'talk') n.talk = clean && !helped ? n.talk + 1 : Math.max(0, n.talk - (clean ? 0 : 1));
  else if (kind === 'page') n.read[id] = (n.read[id] ?? 0) + 1;
  else if (kind === 'night') n.visits += 1;
  return n;
}
/** What a sitting looks like after this step. */
export function after(day, { kind, id, balloons }, isNew) {
  const d = { ...day, words: [...day.words] };
  if (kind === 'word') { d.words.push(id); if (isNew) d.fresh += 1; }
  d.justPopped = Boolean(balloons);
  if (balloons) d.popped += 1;
  if (kind === 'signs' || kind === 'talk') d.pauseAt = d.words.length;
  if (kind === 'talk') { d.talked = true; d.listened = id; }
  if (kind === 'signs') { d.signed = true; d.sign = id; }
  if (kind === 'page') d.paged = true; if (kind === 'letter') d.lettered = true;
  return d;
}
