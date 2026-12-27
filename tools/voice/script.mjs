// Writes script.json, the list of everything that has to be recorded, from the game's own files.
import fs from 'node:fs';
import { ED, LIKE, LINES, NUMBERS } from '../../lines.js';
import { PAGES, SMALL, WORDS } from '../../words.js';
const pairs = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
fs.writeFileSync('script.json', JSON.stringify({ lines: LINES, numbers: NUMBERS, like: LIKE, ed: ED, say: pairs(WORDS, (v) => v.say), small: Object.keys(SMALL), words: pairs({ ...WORDS, ...SMALL }, (v) => v.units), pages: Object.fromEntries(PAGES.map((p) => [p.id, p.text])) }, null, 1));
