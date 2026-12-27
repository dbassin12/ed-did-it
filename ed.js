// The characters, drawn as little puppets out of SVG: Ed, his mom and dad, and Mo the Mole. Feet are at (0, 0) and up is negative.
// Each part that moves is a Thing (see move.js), so a scene can write ed.head.to({ r: 10 }, 200).
import { Thing, svg } from './move.js';

export const INK = '#221833';
const L = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const line = (d, w = 3.4) => `<path d="${d}" fill="none" ${L(w)}/>`;

const eye = (x, y, rx, ry, { look = [0, 0], big = 1 } = {}) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" ${L(2.6)}/>`
  + `<ellipse cx="${x + 2 + look[0]}" cy="${y + 1 + look[1]}" rx="${rx * 0.58 * big}" ry="${ry * 0.56 * big}" fill="${INK}"/>`
  + `<circle cx="${x + 4.4 + look[0]}" cy="${y - 3 + look[1]}" r="${2.7 * big}" fill="#fff"/>${big > 1 ? `<circle cx="${x - 0.6 + look[0]}" cy="${y + 5 + look[1]}" r="1.7" fill="#fff"/>` : ''}`;
const EYES = {
  open: (o) => eye(8, -54, 11.5, 14.5, o) + eye(35, -56, 10, 13, o),
  big: (o) => eye(7, -54, 14, 17, { ...o, big: 1.3 }) + eye(37, -56, 12, 15.5, { ...o, big: 1.3 }),
  wide: (o) => eye(7, -56, 13, 17, { ...o, big: 0.7 }) + eye(36, -58, 11.5, 15.5, { ...o, big: 0.7 }),
  happy: () => line('M-3 -49 Q8 -66 19 -49', 4) + line('M26 -51 Q35 -67 45 -51', 4),
  shut: () => line('M-3 -54 Q8 -42 19 -54', 4) + line('M26 -56 Q35 -45 45 -56', 4),
  sad: (o) => eye(8, -52, 11.5, 13, { ...o, look: [0, 3] }) + eye(35, -54, 10, 12, { ...o, look: [0, 3] }) + line('M-5 -68 L14 -76', 4) + line('M46 -70 L31 -78', 4),
  mad: (o) => eye(8, -51, 11.5, 11.5, o) + eye(35, -53, 10, 10.5, o) + line('M-6 -74 L17 -61', 5) + line('M48 -75 L28 -63', 5),
  squint: () => line('M-2 -60 L15 -53 L-2 -46', 4) + line('M46 -62 L30 -55 L46 -48', 4),
  dizzy: () => [[8, -54], [36, -56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#fff" ${L(2.6)}/>${line(`M${x} ${y} q4 -4 4 1 q-1 6 -7 3 q-5 -5 1 -10 q8 -4 11 4`, 2.4)}`).join(''),
};
const MOUTH = {
  smile: line('M72 -20 Q56 -4 33 -15'),
  grin: `<path d="M74 -23 Q54 -13 31 -19 Q36 4 54 2 Q70 -2 74 -23Z" fill="#7A1F3D" ${L()}/><path d="M40 -4 Q50 -12 63 -6 Q56 2 47 1Z" fill="#FF7F8E"/>`,
  open: `<path d="M75 -24 Q54 -15 30 -20 Q32 16 53 14 Q73 9 75 -24Z" fill="#7A1F3D" ${L()}/><path d="M38 3 Q50 -7 65 1 Q58 12 48 11Z" fill="#FF7F8E"/>`,
  o: `<ellipse cx="60" cy="-10" rx="9" ry="10" fill="#7A1F3D" ${L()}/>`,
  sad: line('M70 -10 Q55 -22 38 -9'),
  flat: line('M70 -14 L40 -12'),
  wobble: line('M71 -13 q-5 -7 -10 0 q-5 7 -10 0 q-5 -7 -10 0'),
  chew: line('M66 -15 Q56 -8 44 -15') + '<ellipse cx="26" cy="-17" rx="12" ry="11" fill="#fff" opacity=".22"/>',
  tongue: line('M72 -20 Q56 -4 33 -15') + `<path d="M52 -10 q1 16 9 15 q8 -2 4 -18Z" fill="#FF7F8E" ${L(2.6)}/>`,
  teeth: `<path d="M74 -22 Q54 -12 31 -18 Q35 0 54 -1 Q71 -4 74 -22Z" fill="#fff" ${L()}/>` + line('M43 -14 L45 -3 M54 -14 L55 -1 M65 -17 L66 -4', 2),
};
const FACE = { // eyes, mouth
  calm: ['open', 'smile'], happy: ['happy', 'grin'], joy: ['happy', 'open'], sleep: ['shut', 'smile'], yawn: ['shut', 'open'], sad: ['sad', 'sad'], beg: ['big', 'wobble'], mad: ['mad', 'teeth'],
  yuck: ['squint', 'tongue'], ouch: ['squint', 'open'], wow: ['wide', 'o'], eat: ['happy', 'chew'], bite: ['open', 'open'], ask: ['wide', 'flat'], sing: ['happy', 'o'], dizzy: ['dizzy', 'wobble'], talk: ['open', 'open'], shiver: ['wide', 'teeth'], cute: ['big', 'smile'],
};

const SHELL = `<path d="M-30 -62 L-21 -72 L-11 -60 L1 -72 L12 -61 L23 -72 L33 -60 C36 -104 -34 -106 -30 -62Z" fill="#FFF6DC" ${L()}/><circle cx="-8" cy="-84" r="4.6" fill="#F7B267"/><circle cx="12" cy="-79" r="3.4" fill="#F7B267"/><circle cx="8" cy="-92" r="2.8" fill="#F7B267"/>`;
const spike = (x, y, r, s = 1) => `<path d="M-9 4 Q-1 -20 9 4Z" transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="var(--spike)" ${L()}/>`;

/** A dinosaur. Ed is the small one; his mom and dad are the same shape, bigger and in other colors. */
export class Dino {
  constructor({ skin = '#19B5A5', dark = '#0E8F86', belly = '#FFF1C4', spikes = '#FFC93C', top = SHELL, extra = '', face = 'calm', size = 1 } = {}) {
    const g = (cls, inner = '') => `<g class="${cls}">${inner}</g>`;
    this.el = svg('g', { class: 'dino' }, g('shade', '<ellipse cx="2" cy="1" rx="50" ry="7" fill="#221833" opacity=".16"/>') + g('all',
      g('tail', `<path d="M14 -46 C-14 -44 -40 -34 -58 -54 C-68 -66 -84 -66 -90 -74 C-92 -58 -88 -34 -64 -18 C-38 -3 -2 -8 14 -12Z" fill="var(--skin)" ${L()}/>${spike(-73, -66, -28, 0.7)}${spike(-54, -53, 24, 0.85)}`)
      + g('legb', `<path d="M-13 -26 L-13 -8 C-13 0 8 0 9 -5 C10 -12 4 -13 3 -14 L4 -26Z" fill="var(--dark)" ${L()}/>`)
      + g('armb', `<path d="M-6 -2 C-12 10 -10 24 -1 27 C8 28 10 18 8 0Z" fill="var(--dark)" ${L()}/>`)
      + g('body', `${spike(-34, -62, -60, 0.9)}${spike(-36, -40, -84, 0.8)}<path d="M-10 -92 C-34 -84 -44 -50 -38 -28 C-33 -8 -10 -4 6 -4 C30 -4 42 -16 42 -38 C42 -62 34 -84 20 -92Z" fill="var(--skin)" ${L()}/><path d="M14 -80 C-4 -72 -10 -48 -6 -28 C-3 -12 8 -8 16 -8 C32 -9 39 -20 39 -38 C39 -56 32 -72 26 -80Z" fill="var(--belly)"/>${line('M5 -58 Q20 -52 35 -58 M1 -40 Q20 -33 38 -40 M3 -23 Q19 -16 35 -22', 2)}`)
      + g('legf', `<path d="M-12 -24 L-11 -8 C-11 1 14 1 15 -5 C16 -12 9 -14 7 -15 L8 -24Z" fill="var(--skin)" ${L()}/>${line('M4 -7 L5 -2 M10 -7 L11 -2', 2)}`)
      + g('head', `${spike(-24, -66, -38, 1.05)}${spike(-38, -44, -66, 1)}${spike(-36, -20, -92, 0.85)}${spike(0, -78, -6, 1.1)}<path d="M-38 -30 C-42 -62 -18 -80 8 -78 C31 -77 44 -66 48 -49 C64 -51 80 -42 80 -26 C80 -7 60 2 36 3 L0 4 C-22 4 -36 -8 -38 -30Z" fill="var(--skin)" ${L()}/><ellipse cx="20" cy="-23" rx="9" ry="6" fill="var(--blush, #FF9D8F)"/><ellipse cx="70" cy="-36" rx="2.6" ry="3.4" fill="${INK}"/>${g('mouth')}${g('eyes')}${g('top', top)}${extra}`)
      + g('armf', `<path d="M-7 -2 C-13 12 -10 27 0 29 C11 30 12 18 9 0Z" fill="var(--skin)" ${L()}/>${line('M-3 27 L-2 22 M4 27 L4 22', 2)}`)));
    for (const [k, v] of Object.entries({ skin, dark, belly, spike: spikes })) this.el.style.setProperty(`--${k}`, v);
    const part = (cls, at) => new Thing(this.el.querySelector(`.${cls}`), at);
    this.root = new Thing(this.el, { s: size }); this.size = size;
    this.shade = part('shade'); this.all = part('all'); this.tail = part('tail'); this.body = part('body'); this.legb = part('legb', { x: -12, y: 0 }); this.legf = part('legf', { x: 16, y: 0 });
    this.armb = part('armb', { x: -12, y: -70, r: 14 }); this.armf = part('armf', { x: 26, y: -68, r: -16 }); this.head = part('head', { x: 2, y: -84 }); this.top = part('top');
    this.rest = { armb: { x: -12, y: -70, r: 14 }, armf: { x: 26, y: -68, r: -16 }, legb: { x: -12 }, legf: { x: 16 }, head: { x: 2, y: -84 }, all: {}, tail: {}, body: {} };
    this.colors = { skin, dark, belly, spike: spikes }; this.look = [0, 0]; this.life = Math.random() * 9; this.face(face);
  }
  face(name) { const [e, m] = FACE[name]; this.now = name; this.eyes = e; this.el.querySelector('.eyes').innerHTML = EYES[e]({ look: this.look }); this.el.querySelector('.mouth').innerHTML = MOUTH[m]; return this; }
  lookAt(x, y) { this.look = [x, y]; if (['open', 'big', 'wide', 'mad'].includes(this.eyes)) this.el.querySelector('.eyes').innerHTML = EYES[this.eyes]({ look: this.look }); return this; }
  paint(colors) { for (const [k, v] of Object.entries({ ...this.colors, ...colors })) this.el.style.setProperty(`--${k}`, v); return this; }
  /** Puts every part back where it belongs, at once, whatever it was doing. */
  reset() { for (const k of ['root', 'shade', 'top', ...Object.keys(this.rest)]) { this[k].moves.clear(); this[k].set({ x: 0, y: 0, r: 0, s: 1, sx: 1, sy: 1, o: 1, ...this.rest[k] }); } this.root.set({ s: this.size }); return this.lookAt(0, 0).face('happy').paint({}).wear(); }
  wear(inner = SHELL) { this.el.querySelector('.top').innerHTML = inner; return this; }
  /** Breathing, blinking and a swaying tail, so that it is never quite still. */
  tick(t) {
    const s = t / 1000 + this.life, b = Math.sin(s * 2.3);
    this.body.nudge({ sy: 1 + b * 0.012 }); this.head.nudge({ y: b * -1.3 }); this.tail.nudge({ r: Math.sin(s * 1.7) * 3 });
    const blink = s % 3.9 < 0.13; if (blink !== this.blinking && ['open', 'big', 'wide', 'sad'].includes(FACE[this.now][0])) { this.blinking = blink; this.el.querySelector('.eyes').innerHTML = EYES[blink ? 'shut' : this.eyes]({ look: this.look }); }
  }
}

const mole = { shut: '<path d="M-7 -21 Q0 -14 7 -21" fill="none" stroke="#221833" stroke-width="3" stroke-linecap="round"/>', open: `<path d="M-9 -23 Q0 -19 9 -23 Q8 -8 0 -8 Q-8 -8 -9 -23Z" fill="#7A1F3D" ${L(2.6)}/><path d="M-5 -12 Q0 -16 5 -12 Q2 -8 -2 -9Z" fill="#FF7F8E"/>`, o: `<ellipse cx="0" cy="-15" rx="5" ry="6" fill="#7A1F3D" ${L(2.6)}/>`, wide: `<path d="M-12 -23 Q0 -19 12 -23 Q10 -5 0 -5 Q-10 -5 -12 -23Z" fill="#7A1F3D" ${L(2.6)}/><path d="M-7 -10 Q0 -16 7 -10 Q3 -5 -3 -6Z" fill="#FF7F8E"/>` };
const dots = { open: `<circle cx="-12" cy="-44" r="4.8" fill="${INK}"/><circle cx="12" cy="-44" r="4.8" fill="${INK}"/><circle cx="-10.4" cy="-45.8" r="1.7" fill="#fff"/><circle cx="13.6" cy="-45.8" r="1.7" fill="#fff"/>`, shut: line('M-17 -43 Q-12 -38 -7 -43 M7 -43 Q12 -38 17 -43', 3), happy: line('M-17 -41 Q-12 -49 -7 -41 M7 -41 Q12 -49 17 -41', 3.2) };
/** Mo the Mole, with his hard hat and lamp. */
export class Mole {
  constructor({ size = 1 } = {}) {
    this.el = svg('g', { class: 'mole' }, `<g class="all"><g class="pawl"><ellipse cx="0" cy="0" rx="10" ry="8" fill="#FF9DB8" ${L(2.6)}/>${line('M-4 -7 l0 5 M2 -7 l0 5', 2)}</g><g class="pawr"><ellipse cx="0" cy="0" rx="10" ry="8" fill="#FF9DB8" ${L(2.6)}/>${line('M-2 -7 l0 5 M4 -7 l0 5', 2)}</g>`
      + `<path d="M-34 0 C-38 -30 -36 -72 0 -72 C36 -72 38 -30 34 0 C24 5 -24 5 -34 0Z" fill="#7A6A86" ${L()}/><path d="M-19 1 C-22 -14 -13 -24 0 -24 C13 -24 22 -14 19 1 C10 4 -10 4 -19 1Z" fill="#C9B8D4"/><ellipse cx="0" cy="-22" rx="19" ry="14" fill="#C9B8D4"/><g class="eyes">${dots.open}</g><ellipse cx="0" cy="-31" rx="8" ry="6" fill="#FF7FA8" ${L(2.5)}/><g class="mouth">${mole.shut}</g>`
      + `<g class="hat"><path d="M-29 -54 A29 26 0 0 1 29 -54 Z" fill="#FFC928" ${L()}/><rect x="-37" y="-58" width="74" height="8" rx="4" fill="#F2A900" ${L()}/><circle cx="0" cy="-69" r="7" fill="#FFF6C8" ${L()}/></g></g>`);
    const part = (cls, at) => new Thing(this.el.querySelector(`.${cls}`), at);
    this.root = new Thing(this.el, { s: size }); this.all = part('all'); this.pawl = part('pawl', { x: -34, y: -16 }); this.pawr = part('pawr', { x: 34, y: -16 }); this.hat = part('hat'); this.life = Math.random() * 9; this.lips = 'shut'; this.eyes = 'open';
  }
  mouth(m) { if (m !== this.lips) { this.lips = m; this.el.querySelector('.mouth').innerHTML = mole[m]; } return this; }
  look(e) { this.eyes = e; this.el.querySelector('.eyes').innerHTML = dots[e]; return this; }
  tick(t) { const s = t / 1000 + this.life; this.all.nudge({ sy: 1 + Math.sin(s * 2.6) * 0.012 }); const b = s % 4.3 < 0.13; if (b !== this.blinking && this.eyes === 'open') { this.blinking = b; this.el.querySelector('.eyes').innerHTML = dots[b ? 'shut' : 'open']; } }
}
