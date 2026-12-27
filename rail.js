// Mo's cart, the way a word is read here: it follows a finger along the letters, and every letter sings until the next one takes over. "Beeed."
import { stage } from './game.js';
import { beat, ease } from './move.js';
import * as sound from './sound.js';
import { RAIL } from './stage.js';
import { soundOf } from './words.js';
import { gate } from './game.js';

// On an iPhone or iPad, a swipe from the edge of the screen goes back a page, unless the game claims that touch.
stage.world.addEventListener('touchstart', (e) => { const x = e.touches[0]?.clientX; if (e.cancelable && (x < 32 || x > innerWidth - 32)) e.preventDefault(); }, { passive: false });

const HELD = 205, QUICK = 430, SHOW = 128, SHOWQUICK = 330; // how fast the cart may go, in units a second

export class Rail {
  constructor(me, id) {
    const { word, cart } = stage; Object.assign(this, { me, word, start: cart.x, goal: cart.x, finish: Math.min(stage.right - 42, word.right + 60) });
    this.locked = true; this.showing = null; // showing: Mo is reading it himself
    this.at = -1; this.far = -1;             // the letter the cart is at, and the furthest one he has taken it to
    this.finger = null; this.used = false; this.rest = 0; this.rolled = 0; this.quiet = false;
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
  sing(i) { this.quiet = false; this.player.enter(i, `snd-${soundOf(this.word.units[i])}`); }

  roll(now) {
    const dt = Math.min(0.05, (now - (this.then ?? now)) / 1000); this.then = now; if (this.locked || !this.player) return;
    const { cart } = stage, last = this.word.tiles.length - 1, quick = this.at >= 0 && this.at < last && !this.player.held(this.at); // a B, D or G is over in a moment, so the cart hurries past it into the next sound: "beee"
    const most = dt * (this.showing ? (quick ? SHOWQUICK : SHOW) : quick ? QUICK : HELD), step = Math.max(-3 * most, Math.min(most, this.goal - cart.x)), back = step < -0.15;
    if (Math.abs(step) > 0.15) {
      cart.set({ x: cart.x + step }); cart.nudge({ y: Math.sin(cart.x / 5) * 0.8 }); this.rest = 0; this.rolled += Math.abs(step); if (this.rolled > 30) { this.rolled = 0; sound.fx('rail'); }
    } else this.rest += dt;
    const i = this.zone(cart.x), stops = this.rest > 0.2 && this.finger != null;
    if (i !== this.at) { this.at = i; stage.glow(i); if (!this.showing && !back) this.far = Math.max(this.far, i); if (i < 0 || back) { this.player.stop(); this.quiet = true; } else this.sing(i); }
    else if (this.quiet && i >= 0 && !back && (step > 0.15 || (stops && !this.tired))) this.sing(i); // going back is silent, until he turns around or stops on a letter
    this.tired = this.tired && this.rest > 0; // it has sung this one, and the cart hasn't moved since
    if (!this.quiet && !this.showing && this.rest > (this.finger == null ? 0.9 : 5)) { this.player.stop(); this.quiet = this.tired = true; }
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
