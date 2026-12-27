import test from 'node:test';
import assert from 'node:assert/strict';
import { ALPHABET, ORDER, PAGES, SMALL, WORDS, lettersIn, lettersOn } from './words.js';

test('a word is exactly its sounds put together', () => {
  for (const [w, { units }] of Object.entries({ ...WORDS, ...SMALL })) assert.equal(units.join(''), w);
});
test('the first 13 words need nothing past H, and each later letter brings at least one new word', () => {
  assert.equal(ORDER.filter((w) => lettersIn(w).every((l) => l <= 'h')).length, 13);
  for (const l of ALPHABET.slice(8)) assert.ok(ORDER.some((w) => lettersIn(w).sort().at(-1) === l || (l === 'c' && w.includes('c'))), `nothing new with ${l}`);
});
test('words come in the order of the alphabet: none needs a letter that comes later than the words after it expect', () => {
  const last = (w) => lettersIn(w).sort().at(-1); let max = 'a';
  for (const w of ORDER) { const l = last(w); assert.ok(l >= max || l <= 'h', `${w} is out of order`); if (l > max) max = l; }
});
test('every page can be read with its own letters: each word on it has recordings', () => {
  for (const p of PAGES) for (const { id } of p.words) assert.ok(WORDS[id] || SMALL[id], `"${p.text}" has ${id}`);
  assert.equal(PAGES.filter((p) => lettersOn(p).every((l) => l <= 'h')).length, 6);
});
test('no page needs a letter that none of its neighbors have reached', () => {
  let max = 'a'; for (const p of PAGES) { const l = lettersOn(p).sort().at(-1); assert.ok(l >= max || l <= 'h' || max <= l, `"${p.text}" comes too late`); if (l > max) max = l; }
});
