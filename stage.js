// The place where everything happens: sky and grass on top, Mo's tunnels underneath. It is drawn in its own units: x = 0 is the middle, y = 0 is the
// grass, up is negative, and a phone held upright is 400 wide. Ed lives on top. The letters, the rails and Mo's cart are down below.
import { Mole, INK } from './ed.js';
import { SPAN } from './letters.js';
import { Thing, beat, ease, svg, tween } from './move.js';

const L = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const ORANGE = '#F2600C';
export const TILE = { y: 92, w: 88, h: 102, size: 84 }, RAIL = 214, STONES = 284;
const wide = (unit) => (unit.length > 1 ? 120 : 'mw'.includes(unit) ? 108 : 'ijl'.includes(unit) ? 74 : TILE.w);
/** Text in the reading font, centered on x, with its line at y. */
export const print = (t, x, y, size, fill = INK, more = '') => `<text x="${x}" y="${y}" font-family="Andika" font-weight="700" font-size="${size}" text-anchor="middle" fill="${fill}" ${more}>${t}</text>`;

export class Stage {
  constructor(back, world) {
    this.back = back; this.world = world; this.layer = {};
    for (const n of ['far', 'cast', 'near', 'ground', 'under', 'high', 'deep', 'top']) { this.layer[n] = svg('g', { class: n }); world.append(this.layer[n]); }
    this.mo = new Mole({ size: 0.62 }); this.cart = null; this.word = null; this.dark = 0; this.living = new Set([this.mo]); this.bits = [];
    beat((t) => { for (const c of this.living) c.tick(t); this.fly(t); });
    this.fit(); window.addEventListener('resize', () => { this.fit(); this.onfit?.(); });
  }
  /** Works out how much of the world fits on this screen. */
  fit() {
    const w = this.world.clientWidth || innerWidth, h = this.world.clientHeight || innerHeight, unit = Math.min(w / 400, h / 711);
    this.unit = unit; this.W = w / unit; this.H = h / unit; this.deep = Math.max(330, Math.min(this.H * 0.44, 400)); this.top = this.deep - this.H; this.left = -this.W / 2; this.right = this.W / 2;
    const box = `${this.left} ${this.top} ${this.W} ${this.H}`; this.back.setAttribute('viewBox', box); this.world.setAttribute('viewBox', box); this.paint();
  }
  /** Turns a point on the screen into a point in the world. */
  where(e) { const r = this.world.getBoundingClientRect(); return { x: (e.clientX - r.left) / this.unit + this.left, y: (e.clientY - r.top) / this.unit + this.top }; }

  /** Everything that stays still: sky, hills, grass, dirt and the tunnel. */
  paint() {
    const m = 24, l = this.left - m, r = this.right + m, t = this.top - m, d = this.deep + m, W = this.W + m * 2; // a little past the edges, for when the ground shakes
    const rnd = (i) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
    const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".85"><ellipse cx="0" cy="0" rx="44" ry="15"/><circle cx="-14" cy="-10" r="17"/><circle cx="12" cy="-14" r="21"/></g>`;
    const pebbles = Array.from({ length: Math.round(W / 16) }, (_, i) => { const x = l + rnd(i) * W, y = 30 + rnd(i + 50) * (d - 36); return `<ellipse cx="${x}" cy="${y}" rx="${4 + rnd(i + 9) * 7}" ry="${3 + rnd(i + 3) * 4}" fill="${rnd(i + 20) > 0.5 ? '#7C4A31' : '#4F2D1F'}"/>`; }).join('');
    const tufts = Array.from({ length: Math.ceil(W / 34) + 1 }, (_, i) => `M${l + i * 34 + rnd(i) * 14} 9 q-5 -12 -9 -14 q7 2 11 10 q0 -12 3 -17 q3 8 2 17 q5 -8 11 -9 q-6 5 -8 13Z`).join(' ');
    this.back.innerHTML = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8EDCF7"/><stop offset=".62" stop-color="#D6F3FA"/><stop offset="1" stop-color="#FFF3CF"/></linearGradient></defs>
      <rect x="${l}" y="${t}" width="${W}" height="${-t + 4}" fill="url(#sky)"/>${cloud(l + W * 0.14, t + 118, 0.9)}${cloud(r - W * 0.12, t + 180, 0.7)}${W > 700 ? cloud(l + W * 0.36, t + 60, 0.8) + cloud(r - W * 0.3, t + 90, 1) : ''}
      <path d="M${l} -58 Q${l + W * 0.22} -128 ${l + W * 0.46} -62 T${l + W * 0.86} -70 T${r + 40} -84 V6 H${l}Z" fill="#A9DE87"/><path d="M${l} -24 Q${l + W * 0.3} -66 ${l + W * 0.6} -26 T${r + 30} -38 V8 H${l}Z" fill="#8FD36C"/>
      <rect class="dusk" x="${l}" y="${t}" width="${W}" height="${-t + 4}" fill="#1D1B4B" opacity="${this.dark}"/>
`;
    const grass = `M${l - 5} 14 V0 Q${l} -6 ${r + 5} 0 V14 ${Array.from({ length: Math.ceil(W / 22) + 1 }, (_, i) => `Q${r - i * 22 - 6} ${i % 2 ? 26 : 21} ${r - i * 22 - 11} 14 Q${r - i * 22 - 16} ${i % 2 ? 19 : 25} ${r - i * 22 - 22} 14`).join(' ')}Z`;
    this.layer.ground.innerHTML = `<rect x="${l}" y="0" width="${W}" height="${d}" fill="#6B3F2A"/>${pebbles}
      <path d="M${l} 30 H${r} V${RAIL + 20} H${l}Z" fill="#3B2219"/><path d="M${l} 30 H${r}" ${L(3)}/><path d="M${l} ${RAIL + 20} H${r}" ${L(3)}/>
      ${this.W > 460 ? [l + W * 0.06, r - W * 0.06] .map((x) => `<rect x="${x - 7}" y="30" width="14" height="${RAIL - 10}" fill="#A8632F" ${L(2.4)}/>`).join('') : ''}<rect x="${l - 6}" y="24" width="${W + 12}" height="11" fill="#C98046" ${L(2.6)}/>
      <g stroke="#7C5A48" stroke-width="6" stroke-linecap="round">${Array.from({ length: Math.ceil(W / 30) }, (_, i) => `<path d="M${l + 8 + i * 30} ${RAIL + 2} v10"/>`).join('')}</g><path d="M${l} ${RAIL + 3} H${r}" stroke="${INK}" stroke-width="7"/><path d="M${l} ${RAIL + 2} H${r}" stroke="#C9C4DB" stroke-width="3.400"/>
      <path d="${grass}" fill="#5CB544" ${L(3)}/><path d="${tufts}" fill="#7ED063"/><path class="dusk2" d="${grass} ${tufts}" fill="#1D1B4B" opacity="${this.dark}"/>`;
    this.dusk = [this.back.querySelector('.dusk'), this.layer.ground.querySelector('.dusk2')];
  }
  /** Turns day into evening (1) or back (0). */
  evening(to, ms = 1600, signal) { const from = this.dark; return tween(ms, (p) => { this.dark = from + (to * 0.78 - from) * p; for (const d of this.dusk) d.setAttribute('opacity', this.dark); }, ease.both, signal); }

  /** Puts a drawing into the world and returns it as a Thing. */
  put(inner, at = {}, layer = 'near') { const el = svg('g', {}, inner), t = new Thing(el, at); this.layer[layer].append(el); return t; }
  add(who, at = {}, layer = 'cast') { who.root.set(at); this.layer[layer].append(who.el); this.living.add(who); return who; }
  drop(who) { this.living.delete(who); who.el.remove(); }
  clear(...names) { for (const n of names) this.layer[n].replaceChildren(); }

  // ---------- little flying bits: dirt, crumbs, stars, hearts ----------
  /** Throws `n` little drawings from a spot. */
  burst(x, y, inner, { n = 10, speed = 260, up = 240, fall = 900, life = 900, size = 1, spin = 300, spread = 1, layer = 'top' } = {}) {
    if (this.still) n = Math.min(n, 5);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.65), draw = Array.isArray(inner) ? inner[i % inner.length] : inner, el = svg('g', {}, draw); this.layer[layer].append(el);
      this.bits.push({ el, x: x + Math.cos(a) * 8 * spread, y, vx: Math.cos(a) * v * spread, vy: Math.sin(a) * v * 0.6 - up * (0.5 + Math.random() * 0.5), fall, r: Math.random() * 360, vr: (Math.random() - 0.5) * 2 * spin, s: size * (0.6 + Math.random() * 0.7), t: 0, life: life * (0.7 + Math.random() * 0.5) });
    }
  }
  fly(now) {
    const dt = Math.min(0.05, (now - (this.then ?? now)) / 1000); this.then = now; if (!this.bits.length) return;
    this.bits = this.bits.filter((b) => { b.t += dt * 1000; if (b.t > b.life) { b.el.remove(); return false; } b.vy += b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.r.toFixed(0)}) scale(${b.s.toFixed(2)})`); if (b.t > b.life - 250) b.el.setAttribute('opacity', ((b.life - b.t) / 250).toFixed(2)); return true; });
  }

  // ---------- the letters ----------
  /** Hangs a word's letters in the tunnel. `gap` is the place that is still empty. */
  hang(units, gap = -1) {
    this.clear('under'); const full = units.reduce((sum, u) => sum + wide(u) + 6, -6), f = Math.min(1, (this.W - 132) / full), total = full * f; let x = -total / 2; const tiles = []; // long words get narrower tiles, so that the cart still fits beside them
    this.word = { units, tiles, left: -total / 2, right: total / 2, gap, size: TILE.size * Math.min(1, f * 1.12) };
    for (const [i, u] of units.entries()) { const w = wide(u) * f; tiles.push(this.tile(u, x + w / 2, w, i === gap)); x += w + 6 * f; }
    this.lit = -1; this.sign = null; this.moveIn(); return this.word;
  }
  tile(u, x, w, empty) {
    const el = svg('g', { class: 'tile' }, empty ? `<rect x="${-w / 2}" y="${-TILE.h / 2}" width="${w}" height="${TILE.h}" rx="16" fill="#241410" stroke="#FFE27A" stroke-width="3" stroke-dasharray="9 8"/>` : this.face(u, w)), t = new Thing(el, { x, y: TILE.y }); this.layer.under.append(el);
    t.unit = u; t.w = w; t.x0 = x; t.empty = empty; return t;
  }
  face(u, w, fill = '#FFF6DC', size = this.word?.size ?? TILE.size) {
    const dotted = u.length > 1 ? `<path d="M-16 ${TILE.h / 2 - 9} H16" stroke="#B9A78C" stroke-width="5" stroke-linecap="round"/>` : `<circle cx="0" cy="${TILE.h / 2 - 9}" r="3.600" fill="#B9A78C"/>`;
    return `<rect class="card" x="${-w / 2}" y="${-TILE.h / 2}" width="${w}" height="${TILE.h}" rx="16" fill="${fill}" ${L(3.4)}/><g class="dots">${dotted}</g>${print(u, 0, 19, size)}`;
  }
  /** Fills the empty place. */
  fill(i) { const t = this.word.tiles[i]; t.empty = false; t.el.innerHTML = this.face(t.unit, t.w); this.word.gap = -1; return t; }
  /** Lights one letter up, or none. */
  glow(i) { if (this.lit === i) return; this.lit = i; this.word?.tiles.forEach((t, k) => { t.el.classList.toggle('on', k === i); if (k === i) { t.el.parentNode.append(t.el); this.cart && this.layer.under.append(this.cart.el); t.to({ s: 1.1 }, 130, ease.back); } else if (t.s !== 1) t.to({ s: 1 }, 160); }); }
  /** The letters click together into one word. */
  async join(signal) {
    const { tiles } = this.word, widths = tiles.map((t) => [...t.unit].reduce((s, c) => { const [a, b] = SPAN[c.toLowerCase()] ?? [5, 55]; return s + (b - a + 9) * (this.word.size / 100); }, 0)), total = widths.reduce((a, b) => a + b, 0); let x = -total / 2;
    this.glow(-1); const moves = tiles.map((t, i) => { const c = x + widths[i] / 2; x += widths[i]; t.el.classList.add('joined'); return t.to({ x: c, s: 1 }, 320, ease.back, signal); });
    const sign = this.put(`<rect x="${-total / 2 - 26}" y="${-TILE.h / 2 - 3}" width="${total + 52}" height="${TILE.h + 6}" rx="18" fill="#FFF6DC" ${L(4)}/>`, { y: TILE.y, s: 0.6, o: 0 }, 'under'); this.layer.under.prepend(sign.el); sign.to({ s: 1, o: 1 }, 300, ease.back, signal); this.sign = sign; await Promise.all(moves);
  }

  // ---------- Mo and his cart ----------
  /** The cart comes in just before the first letter. On a phone that keeps it away from the edge of the screen, where a swipe would mean "go back." */
  moveIn(x = this.word ? Math.min(this.word.left - 8, Math.max(this.left + 62, this.word.left - 46)) : -150) {
    const el = svg('g', { class: 'cart' }); el.append(svg('g', { class: 'mo' })); el.firstChild.append(this.mo.el); this.mo.root.set({ x: 0, y: -20, r: 0, s: 0.62, sx: 1 });
    el.append(svg('g', {}, `<path d="M-35 -34 L35 -34 L28 -7 L-28 -7Z" fill="${ORANGE}" ${L(3)}/><rect x="-39" y="-39" width="78" height="8" rx="4" fill="#C74A05" ${L(3)}/><circle cx="-17" cy="-4" r="7.500" fill="#3A3150" ${L(3)}/><circle cx="17" cy="-4" r="7.500" fill="#3A3150" ${L(3)}/><circle cx="-17" cy="-4" r="2.400" fill="#D8D3E6"/><circle cx="17" cy="-4" r="2.400" fill="#D8D3E6"/><path d="M-9 -22 h13 m-5 -6 l6 6 l-6 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`));
    this.layer.under.append(el); this.cart = new Thing(el, { x: Math.max(this.left + 36, x), y: RAIL }); return this.cart;
  }

  // ---------- the pointing hand ----------
  hand(x, y) {
    // The pointer can overlap another word even after it fades out.
    if (!this.finger) { this.finger = this.put(`<path pointer-events="none" d="M0 0 C-7 0 -9 7 -7 12 L2 38 L-7 33 C-14 30 -20 37 -14 43 L6 64 C12 71 26 73 36 67 C46 61 48 50 44 38 L39 26 C37 20 30 20 29 26 C28 19 20 18 19 25 C18 19 11 19 11 25 L5 5 C4 2 2 0 0 0Z" fill="#fff" ${L(3.6)}/>`, { x, y, o: 0 }, 'top'); } else this.layer.top.append(this.finger.el);
    this.finger.set({ x, y, s: 1.1 }); return this.finger;
  }
  noHand() { if (this.finger) { this.finger.moves.clear(); this.finger.set({ o: 0 }); } }

  // ---------- the pictures to pick from ----------
  /** A row of round windows near the top. Each is a Thing with an `id`. */
  windows(ids, draw) {
    this.clear('high'); const place = this.sill(ids.length), { size } = place(0);
    return ids.map((id, i) => { const { x, y } = place(i), t = this.put(`<clipPath id="pane${i}"><rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="24"/></clipPath><rect class="card" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="24" fill="#fff" ${L(4)}/><g clip-path="url(#pane${i})"><g transform="scale(${size / 130})">${draw(id)}</g></g>`, { x, y, s: 0 }, 'high'); t.id = id; t.el.classList.add('pick'); t.to({ s: 1 }, 320 + i * 70, ease.back); return t; });
  }
  /** Where a row of `n` windows goes on this screen: above Ed, and never behind the corner buttons. */
  sill(n) {
    const gap = Math.min(150, (this.W - 16) / n), crowded = gap * n * this.unit > innerWidth - 140, bar = Math.max(...['home', 'again'].map((id) => document.getElementById(id).getBoundingClientRect().bottom));
    const under = this.top + (crowded ? Math.max(66, (bar + 7) / this.unit) : 66), size = crowded ? Math.max(80, Math.min(gap - 10, 126, -182 - under)) : Math.min(gap - 10, 126), y = Math.max(under + size / 2, Math.min(-206 - size / 2, this.top + 100 + size / 2));
    return (i) => ({ x: (i - (n - 1) / 2) * gap, y, size });
  }
}
