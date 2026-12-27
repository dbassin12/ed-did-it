// Mo's cart, the way a word is read here: it follows a finger along the letters, and the word is heard as slowly as the finger goes, with no gaps between the sounds. "Beeed."
import { stage } from './game.js';
import { beat, ease } from './move.js';
import * as sound from './sound.js';
import { RAIL } from './stage.js';
import { soundOf } from './words.js';
import { gate } from './game.js';

// On an iPhone or iPad, a swipe from the edge of the screen goes back a page, unless the game claims that touch.
stage.world.addEventListener('touchstart', (e) => { const x = e.touches[0]?.clientX; if (e.cancelable && (x < 32 || x > innerWidth - 32)) e.preventDefault(); }, { passive: false });

const START = 205, SLOW = 60, QUICK = 430; // how fast the cart may go, in units a second
const WIGGLE = 30; // this far back over the edge of a letter, he really is going back. Less is only a wiggle, and doesn't start its sound again

export class Rail {
  constructor(me, id) {
    const { word, cart } = stage; Object.assign(this, { me, word, start: cart.x, goal: cart.x, finish: Math.min(stage.right - 42, word.right + 60) });
    this.locked = true; this.showing = null; // showing: Mo is reading it himself
    this.at = -1; this.far = -1;             // the letter the cart is at, and the furthest one he has taken it to
    this.finger = null; this.used = false; this.rest = 0; this.rolled = 0; this.trail = []; this.quiet = false;
    this.idle = () => {};                    // called when he has let go and the cart has stopped: idle(true) if it went all the way
    this.ready = sound.slider(id).then((player) => { this.player = player; });
    const o = { signal: me.signal }, off = beat((t) => this.roll(t)); me.after(() => { off(); this.player?.stop(); });
    stage.world.addEventListener('pointerdown', (e) => { const p = stage.where(e); if (this.locked || this.showing || p.y < 34) return; this.finger = e.pointerId; this.used = true; me.turn(); this.aim(p.x); }, o); // anywhere in the tunnel will do
    addEventListener('pointermove', (e) => { if (e.pointerId === this.finger) this.aim(stage.where(e).x); }, o);
    for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, (e) => { if (e.pointerId === this.finger) this.finger = null; }, o);
  }
  aim(x) { this.goal = Math.max(this.start, Math.min(this.finish, x)); }
  /** Which letter is above this spot: -1 before the first one. */
  zone(x) { const { tiles, left } = this.word; if (x < left - 3) return -1; const i = tiles.findIndex((t) => x < t.x0 + t.w / 2 + 3); return i < 0 ? tiles.length - 1 : i; }
  /** How fast the finger is really getting on, in units a second. Wiggling on the spot is no speed at all. */
  speed(now) { const over = (ms) => { const [t, x] = this.trail.find(([t]) => now - t <= ms) ?? [now, this.goal]; return now - t > 20 ? ((this.goal - x) / (now - t)) * 1000 : 0; }; return Math.max(0, Math.min(over(250), over(110))); }
  sing(i) { this.quiet = false; this.player.enter(i, `snd-${soundOf(this.word.units[i])}`); }

  roll(now) {
    const dt = Math.min(0.05, (now - (this.then ?? now)) / 1000); this.then = now; if (this.locked || !this.player) return;
    const { cart } = stage, { tiles } = this.word, last = tiles.length - 1, on = tiles[this.at], edge = on && (this.at === last ? this.word.right - 5 : on.x0 + on.w / 2 + 3), { left } = this.player;
    const fast = !on ? START : left > 0.03 ? Math.max(SLOW, Math.min(QUICK, (edge - cart.x) / left)) : QUICK; // it reaches the next letter just when this one's sound is over
    const most = dt * fast, step = Math.max(-3 * dt * START, Math.min(most, this.goal - cart.x)), back = step < -0.15; this.trail.push([now, this.goal]); while (this.trail.length > 2 && now - this.trail[0][0] > 250) this.trail.shift();
    if (on && left > 0 && left < 0.18 && this.goal + this.speed(now) * 0.3 > edge) this.player.flow(); // he is nearly at the next letter, so its sound follows on without a gap
    if (Math.abs(step) > 0.15) {
      cart.set({ x: cart.x + step }); cart.nudge({ y: Math.sin(cart.x / 5) * 0.8 }); this.rest = 0; this.rolled += Math.abs(step); if (this.rolled > 30) { this.rolled = 0; sound.fx('rail'); }
    } else this.rest += dt;
    const here = this.zone(cart.x), i = here < this.at ? Math.min(this.at, this.zone(cart.x + WIGGLE)) : here, stops = this.rest > 0.2 && this.finger != null;
    if (i !== this.at) { this.at = i; stage.glow(i); if (!this.showing && !back) this.far = Math.max(this.far, i); if (i < 0 || back) { this.player.stop(); this.quiet = true; } else this.sing(i); }
    else if (this.quiet && i >= 0 && !back && (step > 0.15 || (stops && !this.tired))) this.sing(i); // going back is silent, until he turns around or stops on a letter
    this.tired = this.tired && this.rest > 0; // he has heard this one, and the cart hasn't moved since
    if (!this.quiet && !this.showing && this.rest > 1.5 && this.finger == null) this.quiet = this.tired = true; // he comes back to it later: then he hears this letter again
    if (cart.x >= this.word.right - 5 && i === last && !back && !this.done) this.arrive(); else if (i < last) this.done = false;
    if (this.used && this.finger == null && this.rest > 0.7) { this.used = false; this.idle(false); }
  }
  /** All the way across: the last sound finishes the word. */
  async arrive() {
    this.done = this.locked = this.quiet = true; this.finger = null; this.used = false; const over = this.player.end(), { showing } = this;
    stage.cart.to({ x: this.finish }, 520, ease.out, this.me.signal); await Promise.all([over, this.me.wait(540)]); if (this.me.gone || !this.done) return;
    stage.glow(-1); this.goal = this.finish; this.at = this.zone(this.finish); this.locked = false; if (showing) { this.showing = null; showing.open(); } else this.idle(true);
  }
  /** Lets him drive. */
  free() { this.locked = false; }
  stop() { this.locked = true; this.finger = this.showing = null; this.used = this.done = false; this.player?.stop(); this.quiet = true; stage.glow(-1); }
  /** Back to the beginning. */
  async back() { this.stop(); await stage.cart.to({ x: this.start }, 420, ease.both, this.me.signal); this.goal = this.start; this.at = -1; }
  /** Mo reads the word himself. */
  async show() { await this.back(); await this.ready; const shown = this.showing = gate(); this.goal = this.finish; this.locked = false; await shown; }
  /** The hand shows how: along the rails, from the cart to the end. */
  async hint(turn) { const h = stage.hand(stage.cart.x + 4, RAIL + 2), go = (to, ms, how) => turn.live(h.to(to, ms, how, this.me.signal)); await go({ o: 1 }, 250, ease.out); await go({ x: this.finish }, 1500, ease.both); await go({ o: 0 }, 250, ease.in); }
}
