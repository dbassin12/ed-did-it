// Firefly Forest. Each star lights the part of the letter around it.
// Repeated strokes share stars so the child never has to go over a line twice.
import { STROKES } from './letters.js';
import { beat, ease, svg, tween } from './move.js';
import * as sound from './sound.js';

const star = 'M0 -22 L6.7 -8.7 L21.5 -6.5 L10.8 4 L13.4 19 L0 12 L-13.4 19 L-10.8 4 L-21.5 -6.5 L-6.7 -8.7Z';
const spark = 'M0 -9 Q1.5 -1.5 7 0 Q1.5 1.5 0 9 Q-1.5 1.5 -7 0 Q-1.5 -1.5 0 -9Z';
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
let serial = 0;

function firefly(light) {
  return `<g stroke="#162044" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="-15" cy="9" r="36" fill="${light}" stroke="none"/>
    <g class="wings" fill="#9DF7FF">
      <path d="M-4 0 C-13 -44 -54 -13 -16 -2Z"/>
      <path d="M-5 1 C-30 -28 -49 -1 -23 2Z" fill="#69D8ED"/>
      <path d="M-14 -10 L-20 -14 M-21 -4 L-28 -6" stroke="#EEFFFF" stroke-width="2.2"/>
    </g>
    <path d="M-4 -1 C-30 -8 -38 19 -16 21 Q-5 22 3 9" fill="#FFEC56"/>
    <path d="M-13 -1 Q-3 9 -13 20 M-8 -1 Q2 8 -7 18" stroke="#75452F" fill="none"/>
    <ellipse cx="-21" cy="6" rx="4.5" ry="2.7" fill="#FFFFCB" stroke="none" transform="rotate(-27 -21 6)"/>
    <path d="M6 -13 Q4 -27 -2 -27 M15 -13 Q18 -27 25 -23 M4 12 l-2 5 -4 1 M14 11 l3 6 4 -1" stroke="#AEEAF0" fill="none"/>
    <circle cx="-2" cy="-27" r="3.3" fill="#FFF494"/><circle cx="25" cy="-23" r="3.3" fill="#FFF494"/>
    <ellipse cx="9" cy="-2" rx="17.5" ry="16.5" fill="#514575"/>
    <g fill="white"><ellipse cx="5" cy="-6" rx="6" ry="7.4"/><ellipse cx="18" cy="-6" rx="6" ry="7.4"/></g>
    <g fill="#241941" stroke="none"><circle cx="7" cy="-5" r="3.4"/><circle cx="20" cy="-5" r="3.4"/>
    <circle cx="8" cy="-6.5" r="1.2" fill="#FFF"/><circle cx="21" cy="-6.5" r="1.2" fill="#FFF"/>
    <ellipse cx="-1" cy="3.5" rx="3.1" ry="2" fill="#FF9399"/></g>
    <path d="M7 5 Q12 11 18 5" stroke="#FFF3C9" stroke-width="2.2" fill="none"/>
  </g>`;
}

// Hover beside the next star without obscuring a different part of the letter.
function perch(p, stars) {
  const choices = [];
  for (const side of [-1,1]) for (const dy of [-40,30,0]) {
    const q = {x:p.x + side*(dy ? 62 : 75),y:p.y+dy,sx:-side};
    if (Math.abs(q.x)>154 || q.y<193 || q.y>485) continue;
    const room = Math.min(...stars.map(s=>distance(q,s)));
    choices.push({...q,score:room + Math.abs(q.x)*.18});
  }
  const {x,y,sx} = choices.sort((a,b)=>b.score-a.score)[0];
  return {x,y,sx};
}

export async function glow({me,put,letter,point}) {
  const id = 'forest-' + (++serial), light = `url(#${id}-light)`, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paths = STROKES[letter].map(d=>`<path d="${d}"/>`).join('');
  const board = put(`<defs>
    <radialGradient id="${id}-light"><stop stop-color="#FFFDC6"/><stop offset=".41" stop-color="#FFE73B" stop-opacity=".53"/><stop offset="1" stop-color="#FFD538" stop-opacity="0"/></radialGradient>
    <clipPath id="${id}-mask" clipPathUnits="userSpaceOnUse"></clipPath>
  </defs>
  <rect x="-200" y="145" width="400" height="390" fill="transparent" pointer-events="all"/>
  <g class="constellation" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#0F1638" stroke-width="12.7">${paths}</g>
    <g stroke="#8BDAFF" stroke-width="11.4">${paths}</g>
    <g stroke="#254477" stroke-width="10.4">${paths}</g>
    <g class="glow-guide" stroke="#A9DFFF" stroke-width="1.1" stroke-dasharray=".2 3.4">${paths}</g>
    <g class="lit-trail" clip-path="url(#${id}-mask)">
      <g stroke="#FF9820" stroke-width="11.5">${paths}</g>
      <g stroke="#FFE556" stroke-width="10.1">${paths}</g>
      <g stroke="#FFFAB5" stroke-width="6.8">${paths}</g>
    </g>
  </g>`);
  const root = board.el, trail = root.querySelector('.constellation'), mask = root.querySelector('clipPath');
  root.classList.add('glow-letter');
  const bounds = trail.getBBox(), k = Math.min(6.7,258/bounds.height,247/bounds.width);
  // Include the round caps in WebKit's clipping bounds, even on a thin letter like l.
  root.querySelector('.lit-trail').prepend(svg('rect',{x:bounds.x-9,y:bounds.y-9,width:bounds.width+18,height:bounds.height+18,fill:'transparent'}));
  const left = -k*(bounds.x+bounds.width/2), top = 340-k*(bounds.y+bounds.height/2);
  trail.setAttribute('transform',`translate(${left} ${top}) scale(${k})`);
  const lines = [...trail.querySelectorAll('.glow-guide path')], total = lines.reduce((n,p)=>n+p.getTotalLength()*k,0);
  const gap = Math.max(74,total/9), stars = [];
  for (const path of lines) {
    const len = path.getTotalLength(), count = len<1 ? 0 : Math.max(1,Math.round(len*k/gap));
    for (let i=0;i<=count;i++) {
      const q = path.getPointAtLength(len*i/Math.max(1,count)), x = left+q.x*k, y = top+q.y*k;
      if (stars.some(s=>distance(s,{x,y})<48)) continue;
      const dot = put(`<circle r="26" fill="transparent" pointer-events="all"/>
        <g class="shine"><circle r="42" fill="${light}"/><circle r="26" fill="#203767" stroke="#FFF6B1" stroke-width="2.5"/></g>
        <path d="${star}" fill="#BCF4FF" stroke="#122B53" stroke-width="3.5" stroke-linejoin="round"/>`,{x,y});
      dot.el.classList.add('glow-star');
      dot.el.setAttribute('role','button');
      dot.el.setAttribute('aria-label','Light star '+(stars.length+1));
      dot.el.setAttribute('tabindex','0');
      dot.el.style.cursor = 'pointer';
      stars.push({x,y,dot,q});
    }
  }

  const bug = put(firefly(light),perch(stars[0],stars)), wings = bug.el.querySelector('.wings');
  bug.el.classList.add('firefly');
  bug.el.style.cursor = 'pointer';
  const controller = new AbortController(), active = { signal:controller.signal };
  let target, remaining = stars.length, finger = null, previous, misses = 0, lastTone = -Infinity, done;
  const finished = new Promise(resolve=>{done=resolve;});
  const stop = still ? ()=>{} : beat(t=>{
    bug.nudge({y:4*Math.sin(t/320),r:4*Math.sin(t/240)});
    wings.setAttribute('transform',`scale(1 ${.83+.24*Math.sin(t/49)})`);
    if (target) target.dot.nudge({s:1+.07*Math.sin(t/220)});
  });
  me.after(()=>{stop();controller.abort();});

  function guide() {
    target = stars.find(s=>!s.lit);
    for (const s of stars) if (!s.lit) {
      const big = s===target, el = s.dot.el;
      el.classList.toggle('needed',big);
      el.querySelector('.shine').setAttribute('visibility',big?'visible':'hidden');
      const shape = el.querySelector('path');
      shape.setAttribute('transform',big?'scale(1)':'scale(.58)');
      shape.setAttribute('fill',big?'#FFDA32':'#BCF4FF');
    }
    if (!target) return;
    const {sx,x,y} = perch(target,stars);
    bug.set({sx});
    if (still) bug.set({x,y}); else bug.to({x,y},320,ease.both,me.signal);
  }

  function lightUp(s) {
    if (!s || s.lit || me.gone) return;
    s.lit = true;
    remaining--;
    misses = 0;
    const el = s.dot.el;
    el.classList.remove('needed');
    el.classList.add('lit');
    for (const attr of ['role','tabindex','aria-label']) el.removeAttribute(attr);
    el.style.pointerEvents = 'none';
    el.innerHTML = `<path d="${spark}" fill="#FFF" stroke="#E59722" stroke-width="1.4"/>`;
    s.dot.nudge({});
    const bloom = svg('circle',{cx:s.q.x,cy:s.q.y,r:0});
    mask.append(bloom);
    const radius = (gap*.64+10)/k;
    if (still) bloom.setAttribute('r',radius);
    else tween(310,p=>bloom.setAttribute('r',radius*p),ease.out,me.signal);
    const now = performance.now();
    if (remaining && now-lastTone>140) { sound.fx('tap'); lastTone=now; }
    guide();
    if (!remaining) { controller.abort(); done(); }
  }

  // Every reminder belongs to one turn. Any new touch cancels pending hints.
  async function prompt(speak = false) {
    if (!remaining || me.gone) return;
    const turn = me.turn();
    turn.again = ()=>prompt(true);
    function hint() {
      if (me.gone || turn!==me.now || !target) return;
      point(turn,target.x,target.y);
      return turn.say('trace2');
    }
    if (speak) {
      await turn.say('trail-forest',.12,'this','a-'+letter,.2,'it','snd-'+letter);
      await hint();
    }
    if (turn===me.now && !me.gone) turn.remind(hint,5);
  }
  function hit(p, tap) {
    if (!remaining) return;
    if (tap && distance(p,bug)<33) { lightUp(target); return; }
    let best, near = 38 + Math.min(16,misses*8);
    for (const s of stars) if (!s.lit) {
      const d = distance(p,s);
      if (d<=near) { near=d; best=s; }
    }
    if (best) lightUp(best);
    else if (tap && ++misses>=2) { lightUp(target); }
    else if (tap) point(me.now,target.x,target.y);
  }
  const local = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
  const surface = root.ownerSVGElement;
  surface.addEventListener('pointerdown',e=>{
    if (finger!==null || e.button!==0 || me.gone) return;
    const p = local(e);
    if (Math.abs(p.x)>200 || p.y<145 || p.y>535) return;
    finger=e.pointerId; previous=p;
    sound.hush(); prompt(); hit(p,true);
  },active);
  const drag = e=>{
    if (e.pointerId!==finger || !remaining) return;
    const p = local(e), n = Math.ceil(distance(p,previous)/9);
    for(let i=1;i<=n && remaining;i++) hit({x:previous.x+(p.x-previous.x)*i/n,y:previous.y+(p.y-previous.y)*i/n},false);
    previous=p;
  };
  window.addEventListener('pointermove',drag,active);
  for(const kind of ['pointerup','pointercancel']) window.addEventListener(kind,e=>{
    if (e.pointerId!==finger) return;
    if(kind==='pointerup') drag(e);
    finger=null;
  },active);
  for(const s of stars) {
    const choose = ()=>{ if(!s.lit) { sound.hush(); prompt(); lightUp(s); } };
    s.dot.el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ') {e.preventDefault();choose();}},active);
    s.dot.el.addEventListener('click',e=>{if(e.detail===0)choose();},active);
  }
  guide();
  prompt(true);
  await finished;
  if (me.gone) return;
  const turn = me.turn();
  sound.hush();
  root.classList.add('complete');
  root.querySelector('.lit-trail').removeAttribute('clip-path');
  for (const s of stars) s.dot.to({o:0},350,ease.out,me.signal);
  sound.fx('sparkle');
  if (!still) {
    bug.set({sx:-1});
    bug.to({x:138,y:201},620,ease.back,me.signal);
    for(let i=0;i<12;i++) {
      const a = i*Math.PI/6;
      const twinkle = put(`<path d="${spark}" fill="${i%2?'#FFDD58':'#FFFBD4'}"/>`,{x:115*Math.cos(a),y:340+116*Math.sin(a),s:.3});
      twinkle.to({x:166*Math.cos(a),y:340+169*Math.sin(a),s:1.55,o:0},720+i%3*100,ease.out,me.signal);
    }
  }
  await turn.wait(400);
  const say = ()=>me.say('snd-'+letter,.2,'like-'+letter);
  await say();
  turn.again = say;
  me.again = say;
  stop();
}
