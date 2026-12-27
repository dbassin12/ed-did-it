// Moving pictures: a Thing is a piece of an SVG drawing that can be placed, turned and stretched, and `tween` changes numbers over time.

const NS = 'http://www.w3.org/2000/svg';
/** Makes an SVG element with these attributes and this markup inside. */
export function svg(tag, attrs = {}, inner = '') {
  const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (inner) el.innerHTML = inner; return el;
}

export const ease = {
  line: (p) => p, in: (p) => p * p, out: (p) => 1 - (1 - p) ** 2, both: (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2),
  back: (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2, // goes a little too far, then settles
  boing: (p) => (p === 0 || p === 1 ? p : 2 ** (-9 * p) * Math.sin((p * 9 - 0.75) * 2.0944) + 1),
  drop: (p) => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375; return n * (p -= 2.625 / d) * p + 0.984375; },
};

const running = new Set(), beats = new Set();
let going = false, last = 0;
function frame(now) {
  const dt = Math.min(64, now - last); last = now; // a phone that was busy, or a page that was hidden, picks up where it was
  for (const r of [...running]) { r.at += dt; const p = r.ms ? Math.min(1, r.at / r.ms) : 1; r.fn(r.ease(p), p); if (p === 1) { running.delete(r); r.done(); } }
  for (const b of [...beats]) b(now);
  if (running.size || beats.size) requestAnimationFrame(frame); else going = false;
}
const wakeUp = () => { if (!going) { going = true; last = performance.now(); requestAnimationFrame(frame); } };

/** Calls `fn` with a number going from 0 to 1 over `ms`. Resolves at the end, or never if `signal` stops it first. */
export function tween(ms, fn, how = ease.both, signal) {
  return new Promise((done) => {
    if (signal?.aborted) return;
    const r = { at: 0, ms, fn, ease: how, done: () => done() }; running.add(r); signal?.addEventListener('abort', () => running.delete(r), { once: true }); wakeUp();
  });
}
/** Calls `fn(time)` on every frame. Returns the way to stop. */
export function beat(fn) { beats.add(fn); wakeUp(); return () => beats.delete(fn); }

const START = { x: 0, y: 0, r: 0, s: 1, sx: 1, sy: 1, o: 1 };
export class Thing {
  constructor(el, at = {}) { this.el = el; Object.assign(this, START, at); this.off = {}; this.moves = new Map(); this.draw(); }
  set(to) { Object.assign(this, to); this.draw(); return this; }
  /** A small wobble on top of wherever the thing is. */
  nudge(off) { this.off = off; this.draw(); }
  draw() {
    const o = this.off, f = (n) => Math.round(n * 1000) / 1000;
    const x = this.x + (o.x ?? 0), y = this.y + (o.y ?? 0), r = this.r + (o.r ?? 0), sx = this.s * this.sx * (o.sx ?? 1), sy = this.s * this.sy * (o.sy ?? 1);
    const t = `translate(${f(x)} ${f(y)})${r ? ` rotate(${f(r)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${f(sx)} ${f(sy)})` : ''}`;
    if (t !== this.was) { this.was = t; this.el.setAttribute('transform', t); }
    if (this.o !== this.wasO) { this.wasO = this.o; if (this.o === 1) this.el.removeAttribute('opacity'); else this.el.setAttribute('opacity', f(this.o)); }
  }
  /** Moves to these numbers over `ms`. A newer move of the same number takes over from an older one. */
  to(goal, ms = 300, how = ease.both, signal) {
    const from = {}, mine = {}; for (const k of Object.keys(goal)) { from[k] = this[k]; mine[k] = {}; this.moves.set(k, mine[k]); }
    return tween(ms, (p) => { for (const k of Object.keys(goal)) if (this.moves.get(k) === mine[k]) this[k] = from[k] + (goal[k] - from[k]) * p; this.draw(); }, how, signal);
  }
}
