import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ED, LIKE, LINES, NUMBERS } from './lines.js';
import { ALPHABET, PAGES, SMALL, WORDS } from './words.js';

const { cuts, slow } = JSON.parse(readFileSync(new URL('./voice/index.json', import.meta.url)));
const has = (id) => assert.ok(cuts[id], `nobody recorded "${id}"`);

test('everything Mo and Ed can say has been recorded', () => {
  for (const id of Object.keys(LINES)) has(`l-${id}`);
  for (const id of Object.keys(ED)) has(`ed-${id}`);
  NUMBERS.forEach((_, i) => { if (i) has(`n-${i}`); });
});
test('the family visit has both greetings, the question and the listening game', () => {
  for (const id of ['dad-hi', 'dad-ask', 'mom-here', 'mom-hi', 'w-dad', 'w-mom', 'w-bed', 'l-talk-2', 'l-guess']) has(id);
  for (const id of ['dad', 'mom']) assert.equal(slow[id][3].length, 3);
});
test('every letter has its name, its sound and its picture word', () => { for (const l of ALPHABET) { has(`a-${l}`); has(`snd-${l}`); has(`like-${l}`); assert.ok(LIKE[l]); } });
test('every word can be said, slid through slowly, and acted out', () => {
  for (const w of Object.keys(WORDS)) { has(`w-${w}`); has(`s-${w}`); }
  for (const w of Object.keys(SMALL)) has(`w-${w}`);
  for (const [w, { units }] of Object.entries(WORDS)) { assert.ok(slow[w], `no slow "${w}"`); assert.deepEqual(slow[w][3].map((p) => p.g), units, `the slow "${w}" has other sounds`); }
});
test('a slow word runs on from sound to sound, and nothing in it is repeated', () => {
  for (const [w, [, , long, marks]] of Object.entries(slow)) marks.forEach((m, i) => { const next = marks[i + 1]?.at ?? long + 0.001; assert.ok(!('ls' in m), `"${w}" has a loop`); assert.ok(m.at < next && (m.go ?? next) <= next, `the sounds of "${w}" are out of order`); });
});
test('every page of the book can be read out loud', () => { for (const p of PAGES) has(`p-${p.id}`); });
test('every recording is in a file that is there', () => { for (const bank of new Set([...Object.values(cuts), ...Object.values(slow)].map(([b]) => b))) assert.ok(existsSync(new URL(`./voice/${bank}.mp3`, import.meta.url)), `${bank}.mp3 is missing`); });

test('the digging cue stops after “says”, before the recorded F', () => {
  const [file, start, length] = cuts['l-dig'];
  // In this bank the word ends at 90.455, then an inhale and a stray /f/.
  assert.equal(file, 'mo');
  assert.ok(start + length >= 90.455 && start + length <= 90.49);
  assert.ok(cuts['snd-b'][0] !== file && cuts['snd-f'][0] !== file);
});
test('the sound and word games have all their spoken cues', () => {
  for (const id of ['pop','listen','letter','next','last','built','hungry','cookie','found','yum']) has('mom-' + id);
});

test('listening uses clean single sounds and keeps blended pieces inside the word', async () => {
  const { listening } = await import('./sound.js');
  assert.deepEqual(listening('bed', WORDS.bed.units, 2, slow.bed), ['snd-b', 'snd-e', 'snd-d']);
  for (const [id, word] of Object.entries(WORDS)) if (word.talk) {
    const recording = slow[id];
    for (const level of [0, 1, 2]) {
      const pieces = listening(id, word.units, level, recording);
      assert.equal(pieces.length, level === 2 ? 3 : 2);
      for (const x of pieces) {
        if (typeof x === 'string') has(x);
        else assert.ok(x.from >= 0 && x.to - x.from > .12 && x.to <= recording[2], id);
      }
    }
  }
});
