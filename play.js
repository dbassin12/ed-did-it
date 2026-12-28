// Two short games with Ed's mom. Lessons supply a callback to score guided
// practice. The shelf has no callback and never advances a lesson or a save.
import { canBuild, found, readable, stones } from './brain.js';
import { shake, STAR } from './dig.js';
import { INK } from './ed.js';
import { $, any, clear, ed, enter, game, gate, nap, stage } from './game.js';
import { beat, ease } from './move.js';
import * as sound from './sound.js';
import { print, TILE } from './stage.js';
import { WORDS, soundOf } from './words.js';

const line = 'stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const paints = ['#FF8DA4', '#FFDA57', '#79D8FF', '#AE9AFF', '#75E4A5'];
let introducedBalloons = false, introducedCookies = false;
const bits = paints.map(fill => `<rect width="8" height="12" rx="2" fill="${fill}"/>`);
const balloon = (letter, color) => `
  <path d="M0 52 q-15 17 2 27 t-6 24" fill="none" stroke="${INK}" stroke-width="2.4"/>
  <path d="M0 44 l-8 16 h16 Z" fill="${color}" ${line}/>
  <path class="rim" d="M0 51 C-19 51 -49 25 -49 -7 A49 51 0 1 1 49 -7 C49 25 19 51 0 51Z" fill="${color}" ${line}/>
  <path d="M-40 11 Q1 71 44 4 C40 23 16 48 0 48 Q-23 45 -40 11" fill="#442055" opacity=".12"/>
  <path d="M-35 -25 Q-31 -36 -18 -42" fill="none" stroke="white" stroke-width="8" stroke-linecap="round" opacity=".9"/>
  ${print(letter,0,17,68)}`;

const cookie = word => {
  const chips = Array.from({length:12}, (_,i) => {
    const a = i * Math.PI / 6, x = Math.round(Math.cos(a)*71), y = Math.round(Math.sin(a)*51);
    return `<circle cx="${x}" cy="${y}" r="${i%3+3}" fill="#743925"/>`;
  }).join('');
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = '700 60px Andika';
  const size = Math.min(53, 60 * 101 / pen.measureText(word).width);
  return `<ellipse cy="6" rx="81" ry="60" fill="#B96025" ${line}/>
    <ellipse class="rim" rx="81" ry="60" fill="#FFBF5C" ${line}/>
    ${chips}<ellipse rx="62" ry="41" fill="#C67938"/>
    <ellipse cy="-3" rx="62" ry="40" fill="#FFF7D9"/>
    ${print(word,0, size*.28-2,size)}`;
};
const hat = `<path d="M-31 -67 L-34 -88 C-65 -99 -49 -135 -23 -126 C-21 -154 20 -151 23 -128 C47 -139 65 -98 35 -90 L32 -67Z" fill="#FFFEF8" ${line}/>
  <path d="M-32 -84H33M-17 -99L-14 -86M14 -103L12 -86" stroke="#A7BCDC" stroke-width="5" stroke-linecap="round"/>`;

function begin(kind, id) {
  const me = enter(kind);
  clear(); stage.word = null; ed.reset().face('cute');
  document.body.dataset.word = id;
  me.after(() => { delete document.body.dataset.word; });
  sound.prepare('play', 'words', 'sounds', 'abc');
  return me;
}

// The next set of choices replaces the previous set. A stray double-tap
// can't carry an answer over into the next sound.
async function choose(me, items, good, prompt, retry) {
  const done = gate(), mistakes = [];
  let closed = false, hold = 0, cueEnds = 0;
  const ask = async (first = false) => {
    const turn = me.turn();
    turn.again = () => ask();
    const line = first ? prompt : retry;
    cueEnds = performance.now() + sound.seconds(line) * 1000 + 60;
    await turn.say(...line);
    turn.remind(() => {
      turn.point(good.x, good.y);
      return turn.say(...retry);
    }, 5);
  };
  for (const item of items) me.tap(item, async () => {
    if (closed || performance.now() < hold) return;
    const turn = me.turn();
    if (item === good) {
      closed = true;
      // Let the last sound finish when he taps as soon as he recognizes it.
      const left = cueEnds - performance.now();
      if (left > 0 && left < 900) await me.wait(left);
      sound.hush(); done.open(); return;
    }
    sound.hush();
    hold = performance.now() + 600;
    mistakes.push(item.value);
    shake(item, me.signal);
    ed.face('ask');
    await turn.say(...item.correction);
    if (mistakes.length >= 2 || items.length === 2) turn.point(good.x,good.y);
    await turn.wait(160);
    ed.face('cute');
    ask();
  }, { label: item.value, ready: nap(450) });
  ask(true);
  await done;
  for (const t of items) {
    t.el.removeAttribute('role'); t.el.removeAttribute('tabindex'); t.el.removeAttribute('aria-label');
    if (t !== good) t.to({ s: .15, o: 0 }, 230, ease.in, me.signal).then(() => t.el.remove());
  }
  return mistakes;
}

function bounce(me) {
  ed.face('joy');
  if (!stage.still) ed.all.to({ y: -26 }, 190, ease.out, me.signal).then(() => ed.all.to({ y: 0 }, 220, ease.in, me.signal));
}

// A balloon carries one sound. Keep a distinct set of choices for every
// position, including the two d's in "dad". No timed targets.
export async function balloons(id, finish) {
  const me = begin('balloons',id), units = WORDS[id].units;
  const { tiles } = stage.hang(units);
  stage.cart.el.remove();
  ed.root.set({s:.77}); ed.lookAt(0,-4);
  tiles.forEach(t => {
    t.el.dataset.unit = t.unit;
    t.el.classList.add('empty');
    t.el.innerHTML = `<rect x="${-t.w/2}" y="-49" width="${t.w}" height="99" rx="17" fill="#39202C" stroke="#CD936A" stroke-width="3" stroke-dasharray="8 8"/>`;
  });
  let missed = null;
  for (const [i, unit] of units.entries()) {
    const letter = soundOf(unit), key = 'snd-' + letter, tile = tiles[i];
    tile.el.classList.add('needed');
    const options = stones(game.state, letter);
    while (options.length > 3) options.splice(options.findIndex(x => x !== letter),1);
    const balls = options.map((l,k) => {
      const value = l === letter ? unit : l;
      const b = stage.put(balloon(value,paints[(k+i)%paints.length]), {
        x:(k-(options.length-1)/2)*121, y: -210, s: .4, o: 0
      }, 'high');
      b.value = value; b.correction = ['says', 'snd-'+l];
      b.el.classList.add('balloon','tapme');
      b.to({ y: -216-(k%2)*22, s:1.03, o:1 }, 330 + k*40, ease.back, me.signal);
      return b;
    });
    const good = balls.find(b => b.value === unit);
    const stop = stage.still ? () => {} : beat(t => balls.forEach((b,k) => b.nudge({y:4*Math.sin(t/550+k*3)})));
    me.after(stop);
    const first = i === 0, last = i === units.length-1;
    const intro = first ? (introducedBalloons ? ['mom-letter'] : ['mom-pop',.15,'mom-letter'])
      : last ? ['mom-last'] : i === 1 ? ['mom-next'] : [];
    introducedBalloons = true;
    const errors = await choose(me,balls,good,[...intro,.14,key],['mom-listen',.14,key]);
    if (errors.length) missed = letter;
    stop(); sound.fx('pop'); ed.face('wow');
    stage.burst(good.x,good.y,bits,{ n:12,speed:190,up:120,life:580 });
    good.el.remove();
    const fly = stage.put(stage.face(unit,tile.w),{ x:good.x,y:good.y,s:.62 },'high');
    await fly.to({x:tile.x,y:TILE.y,s:1},360,ease.both,me.signal);
    fly.el.remove(); stage.fill(i); tile.el.classList.remove('empty','needed');
    ed.face('cute');
    await me.say(key);
  }
  // Even a perfect build is prompted. A missed sound doesn't erase an
  // independent reading score or mark a different word as a wrong answer.
  if (finish && missed) game.day.retry = missed;
  finish?.({ helped: true, missedSound: !!missed });
  await stage.join(me.signal);
  bounce(me); stage.burst(0,-120,bits,{ n:22,up:380 });
  await me.say('mom-built',.14,'w-'+id);
  ed.face('happy');
  const replay = () => me.say('w-'+id);
  for (const t of [stage.sign,...tiles]) me.tap(t,replay);
  me.again = replay;
  await me.orange();
}

export async function cookies({ id, options },finish) {
  const me = begin('cookies',id);
  ed.wear(hat).lookAt(0,4);
  const tray = stage.put(`<rect x="-187" y="-78" width="374" height="156" rx="50" fill="#7297BD" ${line}/>
    <rect x="-180" y="-72" width="360" height="137" rx="44" fill="#C1EDF4" stroke="#FFF" stroke-width="5"/>`,{ y:112 },'under');
  const list = options.map((value,i) => {
    const c = stage.put(cookie(value), { x:i===0?-87:87,y:104,s:0 },'high');
    c.value = value; c.correction = ['signsays','w-'+value];
    c.el.classList.add('cookie','tapme'); c.to({s:1},350+i*45,ease.back,me.signal);
    return c;
  });
  const good = list.find(c => c.value === id), cue = ['mom-cookie',.14,'w-'+id];
  const prompt = introducedCookies ? cue : ['mom-hungry',.14,...cue];
  introducedCookies = true;
  const wrong = await choose(me,list,good,prompt,cue);
  finish?.({ wrong });
  ed.face('bite');
  tray.to({o:0},200);
  await good.to({y:-95,x:47,r:18,s:.42},560,ease.both,me.signal);
  good.el.remove(); ed.face('eat'); sound.fx('munch');
  stage.burst(47,-95,'<circle r="5" fill="#F7A43B"/>',{n:13,up:120,speed:120,life:500});
  const tag = stage.put(`<rect class="card" x="-146" y="-54" width="292" height="108" rx="22" fill="#FFF6DC" ${line}/>${print(id,0,19,id.length>4?64:78)}`, {y:100,s:.2,o:0},'under');
  tag.to({s:1,o:1},350,ease.back);
  await me.wait(380);
  bounce(me); stage.burst(12,-186,STAR,{n:6,size:.44,speed:160,up:190});
  await me.say(wrong.length ? 'mom-found' : 'mom-yum',.12,'w-'+id);
  ed.face('happy'); me.again = () => me.say('w-'+id);
  me.tap(tag,me.again,{label:id});
  await me.orange();
}

const last = {};
function different(pool,kind) {
  const next = pool.filter(w => w !== last[kind]);
  return last[kind] = any(next.length ? next : pool);
}

export function practice(me,home) {
  const pop = $('#popWords'), snack = $('#snacks'), pool = found(game.state).filter(w => readable(game.state,w));
  const build = pool.filter(w => canBuild(game.state,w));
  pop.hidden = !build.length; snack.hidden = pool.length < 2;
  if (!pop.firstChild) {
    pop.innerHTML = `<svg viewBox="-90 -90 180 180" aria-hidden="true"><g transform="translate(-32 4) scale(.84) rotate(-18)">${balloon('',paints[2])}</g><g transform="translate(32 -6) scale(.87) rotate(18)">${balloon('',paints[1])}</g><g transform="translate(0 -33) scale(.9)">${balloon('',paints[0])}</g></svg>`;
    snack.innerHTML = `<svg viewBox="-90 -90 180 180" aria-hidden="true"><g transform="rotate(-16)"><circle cy="7" r="76" fill="#AB542B" ${line}/><circle r="76" fill="#FBBB60" ${line}/><path d="M-65 -13 Q-49 -64 1 -65" stroke="#FFE69B" stroke-width="8" stroke-linecap="round" fill="none"/>${[[-39,-19],[16,-43],[46,7],[-40,27],[0,40],[3,-3]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="10" fill="#673426" stroke="#492525" stroke-width="3"/>`).join('')}</g></svg>`;
  }
  me.tap(pop,async () => { await balloons(different(build,'build')); home(); });
  me.tap(snack,async () => {
    const id = different(pool,'snack'), other = any(pool.filter(w => w !== id));
    await cookies({id, options: Math.random()<.5 ? [id,other] : [other,id]}); home();
  });
}
