import test from 'node:test';
import assert from 'node:assert/strict';
import { ALPHABET, ORDER, WORDS, lettersIn, soundOf } from './words.js';
import { FIRST, OWN, STAR, after, alike, bringBack, canBuild, choices, clash, found, fresh, isStar, merge, morning, next, pages, readable, record, revive, ripe, sameSound, startOver, stones, toggle, waiting, wordStep } from './brain.js';

const dice = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
/** Plays whole sittings with a make-believe child who gets things right this often. */
function play(sittings, { right = 0.85, seed = 7, state = fresh(), see = () => {} } = {}) {
  const rng = dice(seed); let s = state;
  for (let i = 0; i < sittings; i++) {
    let day = morning();
    for (let k = 0; ; k++) {
      assert.ok(k < 20, 'a sitting never ends'); const step = next(s, day, { rng }); see(step, s, day);
      if (step.trace) s = record(s, { kind: 'trace', id: step.letter }); else if (step.letter) s = record(s, { kind: 'dig', id: step.letter, wrong: rng() < right ? [] : [step.stones.find((l) => l !== step.letter)] });
      const wrong = step.options && rng() > right ? [step.options.find((o) => o !== step.id)] : [], isNew = step.kind === 'word' && !s.got[step.id];
      s = record(s, { ...step, wrong, helped: step.kind === 'word' && !step.own, time: s.step + 1 }); day = after(day, step, isNew); if (step.kind === 'night') break;
    }
  }
  return s;
}

test('the first sitting is Ed, fed, bed, and then Ed goes to sleep', () => {
  const steps = []; play(1, { right: 1, see: (x) => steps.push(x) });
  assert.deepEqual(steps.map((x) => x.id ?? x.kind), ['Ed', 'fed', 'bed', 'night']);
  assert.deepEqual(steps.slice(0, 3).map((x) => x.letter), [null, 'f', 'b']); assert.ok(steps[1].trace && steps[2].trace);
});
test('four word turns with a different place for listening and signs each morning', () => {
  const days = [[], [], [], []];
  play(4, { right: 1, see: (x, s) => {
    days[s.visits].push(x.balloons ? 'balloons' : x.cookies ? 'cookies' : x.kind === 'word' ? (x.own ? 'read' : 'slide') : x.kind);
  } });
  assert.deepEqual(days.slice(1), [
    ['balloons', 'talk', 'slide', 'slide', 'cookies', 'balloons', 'page', 'night'],
    ['cookies', 'balloons', 'slide', 'talk', 'slide', 'read', 'page', 'night'],
    ['talk', 'balloons', 'slide', 'signs', 'slide', 'read', 'page', 'night'],
  ]);
});
test('a difficult sitting ends after three word turns', () => {
  const state = play(2, { right: 1 }), words = [];
  play(1, { state, right: 0, see: x => { if (x.kind === 'word') words.push(x.id); } });
  assert.equal(words.length, 3);
});
test('balloons and cookies review familiar words with letters that are switched on', () => {
  let builds = 0, cookies = 0;
  play(30, { see: (x, s, day) => {
    if (!x.balloons && !x.cookies) return;
    assert.ok(s.got[x.id] && readable(s, x.id), x.id);
    assert.ok(!day.words.includes(x.id) && day.listened !== x.id && day.sign !== x.id, x.id);
    if (x.cookies) {
      cookies++; assert.equal(x.kind, 'signs');
      assert.equal(x.options.length, 2);
      assert.ok(x.options.every(w => s.got[w] && readable(s, w)));
    } else {
      builds++; assert.equal(x.kind, 'word'); assert.equal(x.own, false);
      assert.ok(s.got[x.id].s < OWN && canBuild(s, x.id));
      assert.ok(!day.justPopped && day.popped < 2);
      for (const u of WORDS[x.id].units) {
        const l = soundOf(u); assert.equal(u.length, 1);
        assert.ok(s.abc.on.some(o => o !== l && !alike(o, l) && !sameSound(o, l)), x.id);
      }
    }
  } });
  assert.ok(builds > 1 && cookies > 1);
  assert.equal(canBuild(fresh(), 'egg'), false, 'gg is a single sound with two letters');
  assert.equal(canBuild(toggle(fresh(), 'b', 1), 'bed'), false);
});
test('guided balloon practice can reach independent reading but cannot earn a star', () => {
  let s = play(1, { right: 1 });
  const step = next(s, morning(), { rng: dice(7) });
  assert.ok(step.balloons);
  const missed = record(s, { ...step, helped: true, missedSound: true });
  assert.equal(missed.got[step.id].s, s.got[step.id].s);
  assert.ok(missed.due.some(d => d.id === step.id));
  for (let i = 0; i < 5; i++) s = record(s, { ...step, helped: true });
  assert.equal(s.got[step.id].s, OWN);
  assert.equal(isStar(s, step.id), false);
});
test('Mole Talk rotates through different words even when the game reopens between sittings', () => {
  let s = play(1, { right: 1 });
  const heard = [];
  for (let i = 1; i <= 12; i++) {
    s = revive(JSON.parse(JSON.stringify(s)));
    assert.equal(s.visits, i);
    s = play(1, { state: s, right: 1, see: (x, _, day) => {
      if (x.kind !== 'talk') return;
      assert.ok(!day.words.includes(x.id) && day.sign !== x.id);
      assert.ok(!heard.slice(-2).includes(x.id), x.id);
      heard.push(x.id);
    } });
    assert.equal(heard.length, i);
  }
});
test('he is never asked to read a letter he hasn’t learned', () => {
  for (const seed of [1, 2, 3, 4, 5]) play(30, { seed, see: (x, s) => { if (['word', 'signs'].includes(x.kind)) for (const l of lettersIn(x.id)) assert.ok(s.abc.on.includes(l), `${x.id} at ${s.abc.on.join('')}`); for (const l of x.stones ?? []) assert.ok(s.abc.on.includes(l)); if (x.kind === 'signs') for (const w of x.options) for (const l of lettersIn(w)) assert.ok(s.abc.on.includes(l)); } });
});
test('there is always a choice, the right answer is in it once, and no two pictures could both be right', () => {
  for (const right of [0.5, 0.8, 1]) play(40, { right, seed: 11, see: (x) => {
    if (!x.options) return; assert.ok(x.options.length >= 2, `${x.kind} ${x.id}`); assert.equal(x.options.filter((o) => o === x.id).length, 1); assert.equal(new Set(x.options).size, x.options.length);
    if (x.kind !== 'signs') for (const a of x.options) for (const b of x.options) assert.ok(a === b || !clash(a, b), `${a} and ${b}`);
  } });
});
test('letters to dig for: the right one is there, C never sits with K, and lookalikes wait until he is sure', () => {
  let s = { ...fresh(), abc: { at: 0, on: ALPHABET } };
  for (const l of ALPHABET) for (const known of [0, 1, 2, 3, 5]) { s.dug[l] = { s: known, at: 0 }; const list = stones(s, l, { rng: dice(known + 3) }); assert.ok(list.includes(l)); assert.equal(list.length, known < 2 ? 3 : 4); for (const o of list) { assert.ok(!sameSound(o, l)); if (known < 3) assert.ok(!alike(o, l), `${l} with ${o}`); } }
});
test('help fades: the cart first, then on his own, and a star only for reading without help', () => {
  let s = fresh(); const word = (o) => { s = record(s, { kind: 'word', id: 'bed', ...o }); };
  assert.equal(wordStep(s, 'bed').own, false); word({ helped: true }); word({ helped: true }); assert.equal(s.got.bed.s, OWN); assert.equal(wordStep(s, 'bed').own, true);
  for (let i = 0; i < 9; i++) word({ helped: true }); assert.ok(!isStar(s, 'bed'), 'sliding the cart every time never earns the star');
  word({}); word({}); assert.equal(s.got.bed.s, STAR); assert.ok(isStar(s, 'bed')); word({ wrong: ['bad'] }); assert.ok(!isStar(s, 'bed')); assert.ok(s.due.some((d) => d.id === 'bed'));
});
test('a child who does well meets every A to H word within two weeks, and then a new letter turns up', () => {
  const s = play(12, { right: 0.95 }); assert.deepEqual(found(s).filter((w) => lettersIn(w).every((l) => l <= 'h')).length, 13); assert.ok(pages(s).length >= 6);
  const later = play(30, { right: 0.95 }); assert.ok(later.abc.on.length > 8, later.abc.on.join(''));
});
test('a child who struggles is not hurried on to new letters', () => { const s = play(30, { right: 0.45 }); assert.deepEqual(s.abc.on, FIRST); assert.equal(ripe(s), null); });
test('all the way to Z', () => { const s = play(400, { right: 0.97 }); assert.equal(s.abc.on.length, 26); assert.equal(found(s).length, ORDER.length); });
test('when a grown-up switches on a letter, its words come up in the next sitting', () => {
  let s = play(5, { right: 1 }); s = toggle(s, 'm', 5); const seen = []; play(1, { state: s, right: 1, see: (x) => seen.push(x) }); assert.ok(seen.some((x) => x.kind === 'word' && lettersIn(x.id).includes('m')) || !waiting(s).some((w) => lettersIn(w).includes('m')), seen.map((x) => x.id).join());
  assert.equal(toggle({ ...s, abc: { at: 0, on: ['a'] } }, 'a', 9).abc.on.length, 1);
});
test('odd sets of letters still make a game', () => { for (const on of [['a'], ['b', 'd'], ['a', 'd'], [...'xyz'], [...'eghk']]) play(6, { state: { ...fresh(), abc: { at: 1, on } } }); });
test('a short alphabet ends the sitting when no other readable words are left', () => {
  const state = play(2, { right: 1 });
  for (const s of [fresh(), state]) {
    const none = { ...s, abc: { at: 10, on: ['a'] } };
    assert.equal(next(none, morning(), { rng: dice(7) }).kind, 'night');
    const one = { ...s, abc: { at: 10, on: ['d', 'e'] } }, words = [];
    play(1, { state: one, right: 1, see: x => {
      if (x.kind === 'word') words.push(x.id);
      assert.ok(!['signs', 'page', 'letter'].includes(x.kind), x.id);
    } });
    assert.deepEqual(words, ['Ed']);
  }
});
test('the last letter dug up is the one that changed', () => {
  let s = play(3, { right: 1 }); const step = wordStep(s, 'bad', { ...morning(), words: ['bed'] }, { rng: dice(1) }); if (!step.own) assert.equal(step.letter, 'a');
  for (const l of FIRST) s = record(s, { kind: 'trace', id: l }); s.got.bag = undefined; delete s.got.bag; assert.equal(wordStep(s, 'bag', { ...morning(), words: ['bad'] }).letter, 'g'); assert.equal(wordStep(s, 'cab', { ...morning(), words: ['dab'] }).letter, s.got.cab?.s >= OWN ? null : 'c');
});
test('a tricky choice is a word that is nearly the same', () => {
  const s = play(12, { right: 1 }), list = choices(s, 'bag', 3, { tricky: true, print: true, rng: dice(5) }).filter((w) => w !== 'bag');
  for (const w of list) assert.ok(WORDS[w].units.filter((u, i) => soundOf(u) === soundOf(WORDS.bag.units[i] ?? '-')).length >= 2, list.join());
});
test('a version 1 save after the original first sitting resumes without changing progress', () => {
  const saved = {
    v: 1, begun: 0, step: 6, abc: { at: 0, on: [...'abcdefgh'] },
    got: { Ed: { s: 1, at: 1 }, fed: { s: 1, at: 3 }, bed: { s: 1, at: 5 } },
    dug: { f: { s: 1, at: 2 }, b: { s: 1, at: 4 } }, read: {},
    due: [{ id: 'Ed', at: 3 }, { id: 'fed', at: 5 }, { id: 'bed', at: 7 }],
    recent: [1, 1, 1], talk: 0, visits: 1, last: 'bed',
  };
  const s = revive(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(s, saved);
  const resumed = play(1, { state: s, right: 1 });
  assert.equal(resumed.visits, 2);
  for (const id of found(s)) assert.ok(resumed.got[id].s >= s.got[id].s);
  assert.deepEqual(revive(JSON.parse(JSON.stringify(resumed))), resumed);
  assert.deepEqual(s, saved);
});
test('saved games: repaired, joined, started over and brought back', () => {
  const s = play(6); assert.deepEqual(revive(JSON.parse(JSON.stringify(s))), s); assert.deepEqual(revive(null), fresh()); assert.deepEqual(revive({ got: { bed: { s: 99 }, zebra: { s: 1 } }, due: 'x', abc: { on: ['b', 7] } }).got, { bed: { s: 5, at: 0 } });
  const a = record(fresh(), { kind: 'word', id: 'bag' }); const j = merge(s, a); assert.ok(j.got.bag && j.step === s.step); assert.deepEqual(merge(a, s), merge(s, a)); assert.equal(merge(s, s), s);
  const picky = toggle(a, 'z', 50); assert.ok(merge(s, picky).abc.on.includes('z')); const [empty, old] = startOver(s, null, 100); assert.equal(found(empty).length, 0); assert.equal(merge(s, empty), empty); const back = bringBack(empty, old, 200); assert.deepEqual(back.got, s.got); assert.equal(merge(back, empty).begun, 200);
});
