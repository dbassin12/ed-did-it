import { clear, ed, enter, perform, stage } from './game.js';
import { hiddenMom } from './family.js';
import { Rail } from './rail.js';
import { talk } from './steps.js';
import * as sound from './sound.js';
import { print } from './stage.js';
import { ease } from './move.js';
import { WORDS } from './words.js';

// A stand-alone visit. No saves, new letters, stars, or changes to the next lesson.
export async function visit(back) {
  const me = enter('family');
  clear(); ed.reset();
  const spot = hiddenMom(stage, ed, me);
  const { tiles } = stage.hang(WORDS.dad.units);
  const rail = new Rail(me, 'dad');
  sound.prepare('family', 'w-o');
  ed.face('cute').lookAt(0, 4);
  await rail.show();
  rail.stop();
  stage.cart.to({ x: stage.right + 70 }, 540, undefined, me.signal);
  await stage.join(me.signal);
  await me.say('w-dad');
  const tags = {};
  const label = (who, x) => {
    const t = stage.put(`<rect class="card" x="-80" y="-48" width="160" height="96" rx="18" fill="#FFF6DC" stroke="#221833" stroke-width="4"/>${print(who, 0, 21, 60)}`,
      { x, y: 114, s: who === 'dad' ? 1 : .6, o: who === 'dad' ? 1 : 0 }, 'under');
    t.el.classList.add('sign');
    t.to({ s: 1, o: 1 }, 350, ease.back, me.signal);
    tags[who] = t;
  };
  const parents = await perform(me, 'dad', { visit: {
    spot,
    moveDad() {
      for (const t of [stage.sign, ...tiles]) t.to({ x: 102 + t.x * .74, y: 114, s: .74 }, 360, ease.both, me.signal);
      me.wait(300).then(() => { stage.clear('under'); label('dad', 102); });
    },
    showMom() { label('mom', -102); },
  } });
  const again = () => { if (!me.busy) visit(back); };
  me.again = again;
  for (const who of ['mom', 'dad']) {
    const d = parents[who];
    const tag = tags[who];
    me.tap(tag, async () => {
      if (me.busy) return;
      me.busy = true; me.turn();
      ed.root.set({ sx: who === 'mom' ? -1 : 1 });
      ed.face('cute').lookAt(3, -3);
      tag.el.classList.add('speaking');
      d.head.to({ r: 8 }, 180, ease.both, me.signal).then(() => d.head.to({ r: 0 }, 220, ease.both, me.signal));
      await me.say('w-' + who);
      tag.el.classList.remove('speaking');
      ed.face('joy');
      me.busy = false; me.nudge?.();
    }, { label: 'Read ' + who });
    d.el.classList.add('tapme');
    me.tap(d, async () => {
      if (me.busy) return;
      me.busy = true;
      me.turn();
      tag.el.classList.add('speaking');
      await parents.greet(who);
      tag.el.classList.remove('speaking');
      me.busy = false; me.nudge?.();
    }, { label: who === 'mom' ? 'Hear Mommy' : 'Hear Daddy' });
  }
  ed.el.classList.add('tapme');
  me.tap(ed, again, { label: 'See the family again' });
  me.after(() => {
    ed.el.classList.remove('tapme');
    for (const k of ['role','tabindex','aria-label']) ed.el.removeAttribute(k);
  });
  const next = me.orange();
  // The arrow sets up a fresh turn. A tap on either dinosaur cancels the hint.
  const hint = me.now;
  if (!stage.still) (async () => {
    await hint.wait(550); await hint.point(-115, -83, 1);
    await hint.point(110, -83, 1);
  })();
  await next;
  const options = Math.random() < .5 ? ['mom','bed'] : ['bed','mom'];
  await talk({ kind: 'talk', id: 'mom', options, level: 1, visit: true });
  back();
}
