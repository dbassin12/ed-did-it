// A surprise when Joey reads dad. Mom can visit before her letters unlock.
// The visit models two name tags. Neither reading score is touched.
import { DAD, MOM, TIE, BOW, Show } from './acts.js';
import { ease } from './move.js';
import * as sound from './sound.js';

function hideout(s) {
  const bush = s.put('bush', { x: -133, y: 5, s: .78 });
  const bow = s.put(BOW, { x: -130, y: -4, r: -9, s: .9 });
  s.every(t => bow.nudge({ r: Math.sin(t / 280) * 7, y: Math.sin(t / 320) * 2 }));
  return { bush, bow };
}

export function hiddenMom(stage, ed, me) {
  const s = new Show(stage, ed, { signal: me.signal, fx: sound.fx });
  const spot = hideout(s);
  me.after(() => { s.stops.forEach(stop => stop()); spot.bush.el.remove(); spot.bow.el.remove(); });
  return spot;
}

export function peek(stage, ed, me) {
  const s = new Show(stage, ed, { signal: me.signal, fx: sound.fx });
  hideout(s);
  ed.face('cute').lookAt(3, -1);
  ed.root.set({ x: 48, sx: -1 });
  ed.head.set({ r: -6 });
  me.after(() => s.end(true));
}

// Use the game's speech analyser to move only the character saying this line.
async function speak(me, speaker, dino, key) {
  const closed = dino.now;
  speaker({ mouth(lip) {
    const face = lip === 'shut' ? closed : 'talk';
    if (dino.now !== face) dino.face(face);
  } });
  await me.say(key);
  speaker(null);
}

async function wave(s, dino) {
  await s.pose(dino, { armf: { r: -126, sy: 1.45 }, head: -5 }, 210);
  for (const r of [-99, -144, -105, -140]) await s.to(dino.armf, { r }, 140);
  await s.pose(dino, { armf: { r: -20, sy: 1 }, head: 0 }, 230);
}

export async function family(s, me, speaker, visit) {
  const { ed, stage } = s;
  sound.prepare('family');
  const { bush, bow } = visit?.spot ?? hideout(s);
  const space = Math.min(1, stage.W / 470);
  const dad = s.guest(DAD, { x: stage.right + 140, y: 0, s: 1.33 * space });
  s.pin(dad, 'body', TIE);
  ed.face('wow').lookAt(3, -3);
  s.to(ed.root, { s: .74 * space, x: -6 }, 420);
  s.fx('stomp'); s.fx('stomp', .36);
  await s.walk(dad, 123, 860, { step: 215, lift: 9 });
  ed.face('cute');
  dad.face('calm');
  const say = (d, name) => speak(me, speaker, d, name);
  wave(s, dad);
  await say(dad, 'dad-hi');
  ed.root.set({ sx: -1 });
  ed.face('ask').lookAt(4, -1);
  dad.lookAt(3, 1);
  s.pose(dad, { head: 9, armf: -64 }, 300);
  visit?.moveDad();
  await say(dad, 'dad-ask');
  // Just enough time to spot the bow. Let Ed turn to see who is hiding.
  await s.run(480, p => bush.set({ r: s.still ? 0 : Math.sin(4 * Math.PI * p) * 5 }));
  const mom = s.guest(MOM, { x: -122, y: 215, s: 1.24 * space });
  stage.layer.cast.append(ed.el);
  bow.el.remove();
  s.to(bush, { x: -201, s: .57 }, 480);
  s.fx('pop');
  await s.to(mom.root, { y: 0 }, 340, s.still ? ease.out : ease.back);
  s.pose(dad, { head: 0, armf: -16 }, 240);
  dad.face('happy');
  ed.face('joy');
  mom.face('calm');
  wave(s, mom);
  s.hop(ed, { h: 29, ms: 360, quiet: true });
  visit?.showMom();
  await say(mom, 'mom-here');
  mom.face('happy');
  s.fx('sparkle');
  s.hearts(0, -208, 7);
  await s.wait(560);
  return { dad, mom, async greet(who) {
    const parent = who === 'mom' ? mom : dad;
    ed.root.set({ sx: who === 'mom' ? -1 : 1 });
    ed.face('cute').lookAt(3, -3);
    parent.face('calm');
    wave(s, parent);
    await say(parent, who + '-hi');
    parent.face('happy'); ed.face('joy');
    s.hearts(parent.root.x * .63, -202, 3);
  } };
}
