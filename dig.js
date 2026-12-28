// Digging up letters. A letter he knows is under one of three or four stones. A new one is big, and he digs it out with his finger.
// A dot and a hand show the way it is written, but he may start anywhere and go any way he likes. Either way it turns into its picture for a moment, so that the letter and its sound stick together.
import { record } from './brain.js';
import { Mole, INK } from './ed.js';
import { calm, ed, game, gate, nap, save, speaker, stage } from './game.js';
import { PICTURE, SPAN, STROKES } from './letters.js';
import { Thing, beat, ease, svg } from './move.js';
import * as sound from './sound.js';
import { STONES, TILE, print } from './stage.js';

const L = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const DIRT = ['<circle r="5" fill="#8A5637"/>', '<circle r="4" fill="#A8754E"/>', '<rect x="-4" y="-3" width="8" height="6" rx="2" fill="#4F2D1F"/>'];
export const STAR = `<path d="M0 -22 L6.500 -7.500 L22 -6 L10.500 4.500 L14 20 L0 12 L-14 20 L-10.500 4.500 L-22 -6 L-6.500 -7.500Z" fill="#FFD93B" ${L(3)}/>`;
const ROCKS = ['#9A93A8', '#A89C93', '#8F9AA8', '#A3937F'];
const stone = (l, i) => `<path d="M-43 22 C-50 -4 -38 -36 -10 -40 C16 -46 42 -30 44 -2 C47 22 40 37 16 38 C-10 41 -36 40 -43 22Z" fill="${ROCKS[i % 4]}" ${L(3.6)}/>
  <path d="M-30 -14 Q-22 -28 -8 -31 M27 24 q8 -4 9 -13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/><g stroke="#fff" stroke-width="9" paint-order="stroke" stroke-linejoin="round">${print(l, 0, 19, 66)}</g>`;
/** A letter's picture, with the middle of the letter at 0, 0. */
const grown = (l, s) => { const [a, b] = SPAN[l]; return `<g transform="scale(${s}) translate(${-(a + b) / 2} 26)">${PICTURE[l]}</g>`; };
const remember = (step, how) => { game.state = record(game.state, { ...step, ...how, time: Date.now() }); save(); };
export const shake = async (t, signal) => { const { x } = t; for (const d of [-9, 9, -6, 6, 0]) await t.to({ x: x + d }, 60, ease.both, signal); };
/** "It's this one": it grows and shrinks with an orange edge around it. */
export function show(t, signal) {
  if (t.el.classList.contains('show')) return; t.el.classList.add('show'); if (calm) return; const { s } = t;
  (async () => { for (let up = true; t.el.classList.contains('show'); up = !up) await t.to({ s: up ? s * 1.13 : s }, 520, ease.both, signal); })();
}
export const unshow = (t) => t.el.classList.remove('show');

/** Digs up the letter that is missing from the word, and puts it in its place. */
export async function dig(me, step) {
  const { letter } = step, spot = stage.word.tiles[step.dig]; let from;
  if (step.trace) { await me.say('new'); await trace(me, letter); remember({ kind: 'trace', id: letter }); from = { x: 0, y: 40 }; } else from = await stones(me, step);
  const fly = stage.put(stage.face(spot.unit, spot.w), { ...from, s: 0.8 }, 'top'); sound.fx('hop');
  await Promise.all([fly.to({ x: spot.x0, s: 1 }, 420, ease.both, me.signal), fly.to({ y: TILE.y }, 420, ease.back, me.signal)]); fly.el.remove();
  stage.fill(step.dig).set({ s: 1.16 }).to({ s: 1 }, 240, ease.back); sound.fx('clunk'); stage.burst(spot.x0, TILE.y + 40, DIRT, { n: 6, speed: 120, up: 90 }); stage.clear('deep'); await me.wait(260);
}

async function stones(me, step) {
  const { letter } = step, known = game.state.dug[letter]?.s ?? 0, found = gate(), wrong = [], n = step.stones.length, gap = Math.min(106, (stage.W - 14) / n), size = gap < 100 ? 0.94 : 1; let asked = 0, hold = 0;
  const rocks = step.stones.map((l, i) => { const t = stage.put(stone(l, i), { x: (i - (n - 1) / 2) * gap, y: STONES, s: 0 }, 'deep'); t.l = l; t.el.classList.add('stone', 'tapme'); t.to({ s: size }, 320 + i * 70, ease.back); return t; });
  const good = rocks.find((t) => t.l === letter); sound.fx('dirt');
  const ask = async (turn = me.turn()) => {
    const say = () => turn.say(asked++ % 2 ? 'which' : 'dig', 0.21, `snd-${letter}`, ...(known < 2 ? [0.3, `snd-${letter}`] : [])); turn.again = () => ask(); if (wrong.length > 1) turn.point(good.x, good.y);
    await say(); turn.remind((i) => { if (i || wrong.length) turn.point(good.x, good.y); return say(); });
  }; ask();
  for (const t of rocks) me.tap(t, async () => {
    if (found.done || performance.now() < hold) return; const turn = me.turn(); if (t === good) { found.done = true; found.open(); return; }
    hold = performance.now() + 700; if (!wrong.includes(t.l)) wrong.push(t.l); sound.fx('wrong'); shake(t, me.signal); t.to({ o: 0.55 }, 200); if (wrong.length > 1) show(good, me.signal);
    await turn.say('says', `snd-${t.l}`); await turn.wait(250); ask(turn);
  }, { label: t.l, ready: nap(650) });
  await found; if (wrong.length) game.day.retry = letter;
  remember({ kind: 'dig', id: letter }, { wrong }); unshow(good);
  sound.hush(); sound.fx('tap'); stage.burst(good.x, good.y, DIRT, { n: 16, speed: 240, up: 200 }); for (const t of rocks) if (t !== good) t.to({ y: STONES + 130 }, 380, ease.in);
  good.el.innerHTML = grown(letter, 0.92); good.set({ s: 0.7 }); good.to({ s: 1.12 }, 260, ease.back); await me.wait(230); await (known < 3 ? me.say(`snd-${letter}`, 0.08, `like-${letter}`) : me.say(`a-${letter}`, 0.05, `snd-${letter}`));
  good.el.remove(); return { x: good.x, y: good.y };
}

const PEN = 15, NEAR = 18, SPOT = 7, ENOUGH = 0.92; // how wide the letter is dug, how far off the line a finger may be, how much one touch digs, and how much of a stroke makes it whole
/** One big letter, dug out of the dirt with a finger. */
export async function trace(me, letter) {
  const { left, right, top, W, H } = stage, [a, b] = SPAN[letter], high = 'bdfhkltij'.includes(letter) ? 74 : 50, low = 'gjpqy'.includes(letter) ? 22 : 2;
  const room = Math.min(H - 270, 420), scale = Math.min(4.6, room / (high + low + 16), Math.min(W - 60, 440) / (b - a + 22)), cy = top + 96 + room / 2, ox = (-(a + b) / 2) * scale, oy = cy + ((high - low) / 2) * scale;
  const place = (p) => ({ x: ox + p.x * scale, y: oy + p.y * scale }), draw = (cls, color, width, more = '') => `<g class="${cls}">${STROKES[letter].map((d) => `<path d="${d}" stroke="${color}" stroke-width="${width}" ${more}/>`).join('')}</g>`;
  const lumps = Array.from({ length: 26 }, (_, i) => `<ellipse cx="${left + ((i * 73.7) % W)}" cy="${top + ((i * 137.3) % H)}" rx="${7 + (i % 4) * 3}" ry="${5 + (i % 3) * 2}" fill="${i % 2 ? '#8A5637' : '#643B25'}"/>`).join('');
  const wall = stage.put(`<rect class="soil" x="${left - 40}" y="${top - 40}" width="${W + 80}" height="${H + 80}" fill="#7A4A30"/>${lumps}<g class="letter" transform="translate(${ox} ${oy}) scale(${scale})" fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${draw('rim', INK, PEN + 2)}${draw('hole', '#4A2A1C', PEN)}${draw('done', '#FFE9B0', PEN)}${draw('way', '#FFF6DC', 1.3, 'stroke-dasharray=".1 4.600"')}</g>`, { o: 0 }, 'top');
  const way = [...wall.el.querySelectorAll('.way path')], lines = [...wall.el.querySelectorAll('.done path')].map((path) => { // each stroke as a row of points, to be dug in any order
    const long = path.getTotalLength(), n = Math.max(1, Math.ceil(long / 1.5)), pts = Array.from({ length: n + 1 }, (_, i) => { const q = path.getPointAtLength((long * i) / n); return { x: q.x, y: q.y }; }); path.style.strokeDasharray = `0 ${long + 50}`; path.style.opacity = 0; return { path, long, pts, dug: pts.map(() => false), whole: false }; // nothing dug yet
  });
  const dot = stage.put(`<g class="pulse"><circle r="21" fill="#4CC24A" ${L(3.6)}/><circle r="8" fill="#fff"/></g>`, { s: 0 }, 'top'), mo = new Mole(); mo.root.set({ x: 0, y: stage.deep + 90, s: 1.25 }); stage.layer.top.append(mo.el); stage.living.add(mo); speaker(mo); me.after(() => stage.drop(mo));
  let s = 0, k = 0, dug = 0, spot = null, finger = null, was = null, open = false, over = false; const out = gate(), here = () => place(lines[s].pts[k]); // s, k: where the first bit that is still to be dug starts
  /** Mo digs right behind the finger, and otherwise he watches from below. */
  const home = () => mo.root.to({ x: 0, y: stage.deep - 26, s: 1.25 }, 380, ease.back), show = () => { dot.set({ ...here(), o: finger == null ? 1 : 0 }); if (finger != null && spot) { const p = place(spot); mo.root.moves.clear(); mo.root.set({ x: p.x, y: p.y + 24, s: 0.62 }); } way.forEach((w, i) => w.setAttribute('opacity', lines[i].whole ? 0.25 : 1)); };
  await wall.to({ o: 1 }, 260, ease.out, me.signal); show(); home(); dot.to({ s: 1 }, 300, ease.back);
  /** Draws the parts of a stroke that have been dug: a row of dashes and gaps. */
  const strokes = ({ path, long, pts, dug: d }) => { const at = (i) => (long * i) / (pts.length - 1), dash = [0]; let pen = 0; for (let i = 0; i < d.length; i++) if (d[i]) { const from = i; while (d[i + 1]) i++; dash.push(at(from) - pen, at(i) - at(from) + 0.01); pen = at(i) + 0.01; } path.style.strokeDasharray = [...dash, long + 50].join(' '); path.style.opacity = 1; };
  /** Digs the letter where the finger is: the nearest bit of it, and whatever else is right there. Any stroke, any direction. */
  const reach = (q) => {
    let near = NEAR, best = null; const far = (p, o) => Math.hypot(p.x - o.x, p.y - o.y); for (const { pts } of lines) for (const p of pts) { const d = far(p, q); if (d < near) { near = d; best = p; } }
    if (!best) return; spot = best; let whole = false, fresh = 0;
    for (const l of lines) {
      if (l.whole) continue; let n = 0; l.pts.forEach((p, i) => { if (!l.dug[i] && far(p, best) <= SPOT) { l.dug[i] = true; n++; } }); if (!n) continue; fresh += n;
      if (l.dug.filter(Boolean).length >= l.pts.length * ENOUGH || l.pts.length < 6) { l.dug.fill(true); l.whole = whole = true; l.path.style.strokeDasharray = 'none'; l.path.style.opacity = 1; } else strokes(l); // the dot of an i is one tap
    }
    if (!fresh) return; dug += fresh; if (dug > 7 || whole) { dug = 0; const p = place(best); sound.fx('dirt'); stage.burst(p.x, p.y, DIRT, { n: 3, speed: 150, up: 120, life: 500 }); }
    if (whole) sound.fx('clunk'); const next = lines.findIndex((l) => !l.whole); if (next < 0) { over = true; out.open(); } else { s = next; k = lines[s].dug.indexOf(false); }
  };
  const follow = (e) => { const p = stage.where(e), q = { x: (p.x - ox) / scale, y: (p.y - oy) / scale }, from = was ?? q, n = Math.max(1, Math.ceil(Math.hypot(q.x - from.x, q.y - from.y) / 2)); was = q; for (let i = 1; i <= n && finger != null && !over; i++) reach({ x: from.x + ((q.x - from.x) * i) / n, y: from.y + ((q.y - from.y) * i) / n }); show(); };
  const o = { signal: me.signal }; stage.world.addEventListener('pointerdown', (e) => { if (over || !open) return; me.turn(); finger = e.pointerId; was = null; follow(e); }, o);
  addEventListener('pointermove', (e) => { if (e.pointerId === finger && !over) follow(e); }, o); for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, (e) => { if (e.pointerId === finger && !over) { finger = null; show(); home(); help(); } }, o);
  /** The hand draws the next bit, from the dot on. */
  const demo = async (turn) => { const { pts, dug: d } = lines[s], from = k, more = d.indexOf(true, k), to = more < 0 ? pts.length - 1 : more, h = stage.hand(here().x, here().y), ms = 300 + (to - from) * 24; await turn.live(h.to({ o: 1 }, 200, ease.out, me.signal)); const t0 = performance.now(), off = beat(() => { if (me.now !== turn) { off(); return; } const p = Math.min(1, (performance.now() - t0) / ms); h.set(place(pts[from + Math.round((to - from) * p)])); }); me.after(off); await turn.wait(ms); off(); h.set({ o: 0 }); };
  const help = () => { const turn = me.turn(); turn.again = ask; turn.remind(() => { demo(turn); return turn.say('trace2'); }, 5); };
  const ask = async () => { const turn = me.turn(); turn.again = ask; me.wait(1300).then(() => { open = true; }); await turn.say('this', `a-${letter}`, 0.25, 'it', `snd-${letter}`, 0.25, `snd-${letter}`); demo(turn); await turn.say('trace'); turn.remind(() => { demo(turn); return turn.say('trace2'); }); }; ask();
  await out; me.turn(); dot.el.remove(); home(); mo.look('happy'); sound.fx('star'); stage.burst(0, cy, STAR, { n: 10, speed: 320, up: 260, size: 0.8 }); await me.say('dug');
  wall.el.querySelector('.letter').replaceWith(svg('g', { transform: `translate(${ox} ${oy}) scale(${scale})` }, PICTURE[letter])); sound.fx('pop'); stage.burst(0, cy, DIRT, { n: 18, speed: 380, up: 200 });
  const capital = new Thing(svg('g', {}, print(letter.toUpperCase(), 0, 0, 88, '#FFF6DC')), { x: right - 58, y: top + 138, s: 0 }); wall.el.append(capital.el); capital.to({ s: 1 }, 320, ease.back);
  await me.say(`snd-${letter}`, 0.2, `snd-${letter}`, 0.2, `like-${letter}`); await me.wait(500); speaker(null); stage.drop(mo); await wall.to({ o: 0 }, 260, ease.in, me.signal); wall.el.remove(); stage.layer.cast.append(ed.el);
}
