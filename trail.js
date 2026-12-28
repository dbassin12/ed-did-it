// Six adventures, either on the free-play map or as short rounds in a sitting.
// Only the map writes map stars. Lessons report their result to the caller.
import { $, clear, enter, game, gate, nap, speaker, stage, press as pressCard } from './game.js';
import { DAD, MOM, TIE } from './acts.js';
import { Dino, INK } from './ed.js';
import { STAR, shake } from './dig.js';
import { print } from './stage.js';
import { Thing, svg, ease, tween } from './move.js';
import { WORDS, soundOf } from './words.js';
import * as sound from './sound.js';
import { picture } from './pictures.js';
import { glow } from './glow.js';
import { scenery } from './scenery.js';
import { names, score, finish, plan, mix, partner } from './trail-words.js';
import { apple, at, card, disk, engine, envelope, house, icons, label, mapGround, mapIcon, pad, pearl, shell, stopIcon, stops, wagon } from './trail-art.js';

const colors = ['#FC625B','#4AC8F1','#FFC533','#8B66D6'];
const confetti = colors.map(fill=>`<rect width="8" height="13" rx="3" fill="${fill}"/>`);
const offset = () => stage.top + (stage.H-711)/2;
const replay = (me,line) => () => me.say(...line);

// Everything shares one screen coordinate system, including rotated phones.
function screen(name, background) {
  const me = enter(name);
  clear(); stage.clear('far'); stage.word = null;
  const root = stage.put(background,{ y:offset() },'high');
  me.refit = () => root.set({y:offset()});
  const put = (markup, props={}) => {
    const el = svg('g',{},markup);
    root.el.append(el);
    return new Thing(el, props);
  };
  function friend(id,x,y,s,sx=1) {
    const d = new Dino(id==='mom'?MOM:id==='dad'?DAD:{});
    if (id==='dad') d.el.querySelector('.body').insertAdjacentHTML('beforeend',TIE);
    d.root.set({x,y,s,sx});
    root.el.append(d.el);
    stage.living.add(d);
    me.after(()=>stage.drop(d));
    return d;
  }
  const point = (turn,x,y) => turn.point(x,offset()+y,2);
  const burst = (x,y,art=confetti,n=13) => stage.burst(x,offset()+y,art,{n,up:185,speed:155,size:art===STAR?.46:1,life:800});
  me.after(()=>{
    root.el.remove();
    delete document.body.dataset.answer;
    delete document.body.dataset.stage;
    delete document.body.dataset.lesson;
  });
  return {me,put,friend,point,burst};
}

let leave;
const introduced = new Set();
const intro = (n,clip) => {
  if(introduced.has(n))return [];
  introduced.add(n);
  return [clip,.18];
};
export function trailButton(me,back) {
  const btn = $('#trail');
  if (!btn.firstChild) btn.innerHTML = mapIcon;
  btn.hidden = false;
  me.after(()=>{btn.hidden = true;});
  me.tap(btn,()=>openTrail(back),{ready:nap(160)});
}
export function openTrail(back) {
  sound.unlock();
  leave = back;
  map(true);
}
export function exitTrail() {
  if (document.body.hasAttribute('data-lesson')) return false;
  if (document.body.dataset.scene === 'journey') { map(); return true; }
  if (document.body.dataset.scene === 'trail') { leave(); return true; }
  return false;
}

function map(greet=false) {
  const {me,put,point} = screen('trail',mapGround());
  const {done} = score(game.state.begun);
  const next = names.findIndex((_,i)=>!done.includes(i+1));
  put(`<g stroke="${INK}" stroke-width="9" stroke-linejoin="round" paint-order="stroke">${label('Ed’s Trail',0,76,48,'#fff')}</g>`);
  put(card(0,0,110,40)+at(-33,0,.65,STAR)+label(done.length+' / 6',15,8,22),{y:666});
  names.forEach((name,i)=>{
    const [x,y]=stops[i], n=i+1, t=put(stopIcon(i,name,done.includes(n)),{x,y,s:stage.still?1:.6});
    t.el.classList.add('stop','tapme'); t.el.dataset.stage = n;
    if(!stage.still)t.to({s:1},240+i*45,ease.back,me.signal);
    me.tap(t,()=>{ sound.fx('tap'); visit(n); },{label:name+(done.includes(n)?', completed':'')});
  });
  const ask = async (first=false) => {
    const turn=me.turn();
    turn.again=()=>ask(true);
    if(first) await turn.say(greet?'trail-map':'trail-map-again');
    if(next>=0) turn.remind(()=>point(turn,...stops[next]),4);
  };
  ask(greet);
}

// A choice is a single turn. It has no map stars or numerical order.
async function pickTrip(choices) {
  const {me,put,friend,point} = screen('fork',scenery(5));
  const chosen = gate();
  const family = game.state.visits%6===1;
  const ed = friend('Ed',0,337,family ? .67 : 1.02);
  ed.face('joy');
  put(card(0,0,235,63)+label('You pick!',0,13,40),{y:106});
  const colors = ['#68DEEC','#FFE393','#99DAFC','#294282','#FFDC89','#9AE3BC'];
  for (const [i,trip] of choices.entries()) {
    const n = trip.stage, x = i ? 96 : -96;
    const button = put(disk(82,'#FFFAE7')+disk(72,colors[n-1])+at(0,0,1.27,icons[n-1])
      +card(0,80,172,46)+label(names[n-1],0,87,21),{x,y:471,s:stage.still?1:.65});
    button.el.classList.add('stop','tapme');
    button.el.dataset.stage = n;
    if (!stage.still) button.to({s:1},300+100*i,ease.back,me.signal);
    me.tap(button,()=>{ sound.fx('tap'); chosen.open(trip); },{label:names[n-1]});
  }
  const invite = async () => {
    speaker(null);
    const t = me.turn();
    t.again = invite;
    await t.say('trail-map');
    t.remind(async i => {
      await point(t,i%2?96:-96,471);
      await point(t,i%2?-96:96,471);
      await t.say('trail-map-again');
    },5);
  };
  // Sometimes the whole family comes along. The greetings are optional.
  if (family) {
    for (const [id,side] of [['mom',-1],['dad',1]]) {
      const guest=friend(id,side*124,320,.83,-side);
      guest.face('happy');
      const wave=async()=>{
        if(stage.still)return;
        for(const r of [-116,-82,-133,-22]) await guest.armf.to({r},185,ease.both,me.signal);
      };
      wave();
      me.tap(guest,async()=>{
        const t=me.turn();
        t.again=invite;
        wave();
        ed.root.set({sx:side});
        speaker({mouth:lip=>{
          const face=lip==='shut'?'happy':'talk';
          if(guest.now!==face)guest.face(face);
        }});
        await t.say(id+'-hi');
        speaker(null);
        t.remind(invite,4);
      },{label:id==='mom'?'Hear Mommy':'Hear Daddy'});
    }
  }
  invite();
  return me.live(chosen);
}

export async function outing(choices, onFinish) {
  const trip = choices.length===1 ? choices[0] : await pickTrip(choices);
  await visit(trip.stage,trip.lesson,result=>onFinish(trip,result));
}

async function visit(n,lesson=plan(game.state,n),onFinish=null) {
  const ctx = screen('journey',scenery(n));
  const {me,put,burst} = ctx;
  document.body.dataset.stage=n;
  const begun=game.state.begun;
  if (onFinish) {
    document.body.dataset.lesson='true';
    ctx.result={wrong:[],missed:null,helped:false};
  }
  put(card(0,0,211,47)+label(names[n-1],0,9,26),{y:87});
  sound.prepare('abc','sounds','mo','words','trail');
  const games=[pond, beach, train, async c=>glow({...c,letter:lesson}), mail, picnic];
  // A parent can disable enough letters that there isn't a word or pair.
  // Keep that stage playable by practicing an enabled letter in the same scene.
  if(!lesson || !lesson.length) await glow({...ctx,letter:game.state.abc.on[0]});
  else await games[n-1](ctx,lesson);
  if(me.gone)return;
  if (onFinish) {
    onFinish(ctx.result);
    burst(0,326,confetti,14);
    sound.fx('right');
    if(!me.again) me.again=replay(me,['good-2']);
    await me.orange();
    return;
  }
  const already=score(begun).done.includes(n);
  const result=finish(begun,n);
  const badge=put(STAR,{x:117,y:90,s:.1});
  badge.to({s:1.33},330,ease.back,me.signal);
  burst(113,99,confetti,16);
  const complete=!already && result.done.length===6;
  sound.fx(complete?'big':'star');
  await me.wait(complete?950:480);
  if(complete) {
    burst(-90,260,STAR,15);burst(90,265,STAR,15);
    await me.say('trail-all');
  }
  if(!me.again) me.again=replay(me,['good-2']);
  await me.orange();
  map();
}

// Shared interaction. Only the current round can answer, even after a
// double-tap, replay, or return to the map. Wrong taps are always retryable.
async function ask(ctx,options,id,say,correct) {
  const {me,point}=ctx, gateDone=gate();
  const good=options.find(t=>t.key===id);
  let hold=false, closed=false, mistakes=0;
  const cue=async (first=false) => {
    const turn=me.turn();
    turn.again=()=>cue();
    await say(turn,first);
    turn.remind(async i=>{
      if(mistakes || i>0) {
        if(ctx.result)ctx.result.helped=true;
        point(turn,good.x,good.y);
      }
      await say(turn,false);
    },5);
  };
  document.body.dataset.answer=id;
  for(const item of options) {
    item.el.classList.add('trail-choice','tapme');
    me.tap(item,async()=>{
      if(closed || hold)return;
      const turn=me.turn(); sound.hush();
      if(item===good){closed=true; gateDone.open();return;}
      hold=true; mistakes++;
      if(ctx.result) {
        if(!ctx.result.wrong.includes(item.key))ctx.result.wrong.push(item.key);
        if(correct===soundMistake)ctx.result.missed=soundOf(id);
      }
      shake(item,me.signal);
      await turn.wait(340); hold=false;
      await correct(turn,item.key);
      point(turn,good.x,good.y);
      await turn.wait(1000);
      cue();
    },{label:item.key,ready:nap(440)});
  }
  cue(true);
  await gateDone;
  delete document.body.dataset.answer;
  options.forEach(t=>{
    t.el.classList.remove('trail-choice','tapme');
    for(const attr of ['role','aria-label','tabindex']) t.el.removeAttribute(attr);
    if(t!==good)t.to({s:.1,o:0},250,ease.in,me.signal).then(()=>t.el.remove());
  });
  return good;
}
const mistake = (turn,key)=>turn.say('that','w-'+key);
const soundMistake = (turn,key)=>turn.say('says','snd-'+soundOf(key));
const choice = (ctx,key,markup,x,y) => {
  const t=ctx.put(markup,{x,y,s:stage.still?1:.72,o:0});
  t.to({o:1,s:1},260,ease.back,ctx.me.signal); t.key=key;
  return t;
};
function meter(ctx,n) {
  const lights=Array.from({length:n},(_,i)=>ctx.put('',{x:(i-(n-1)/2)*32,y:577}));
  const update=i=>lights.forEach((t,k)=>{t.el.innerHTML=at(0,0,.69,k<i?STAR:disk(14,'#FFF5CB'));});
  update(0); return update;
}

async function pond(ctx,pairs) {
  const {me,put,friend,burst}=ctx, progress=meter(ctx,pairs.length);
  const lily=put(pad,{y:298,s:.74});
  const ed=friend('Ed',0,285,.78);
  ed.face('cute').lookAt(0,3);
  for(const [i,{id,other}] of pairs.entries()) {
    const row=mix([id,other]).map((l,k)=>choice(ctx,l,pad+print(l,5,19,79), k?96:-96,449));
    const welcome = i===0 ? intro(1,'trail-pond') : [];
    const good=await ask(ctx,row,id,(turn,first)=>turn.say(...(first?welcome:[]),'which',.15,'snd-'+id),soundMistake);
    const x=good.x;
    sound.fx('hop');
    ed.face('joy');
    ed.el.parentNode.append(ed.el);
    await tween(540,t=>ed.root.set({x:t*x,y:285+146*t-295*t*(1-t)}),ease.line,me.signal);
    progress(i+1);burst(x,455,'<circle r="6" fill="#BDFAFF" stroke="#5DBFEE" stroke-width="2"/>');
    await me.say('snd-'+id,.12,'like-'+id);
    if(i<pairs.length-1){
      await Promise.all([good.to({o:0},290),ed.root.to({x:0,y:285},440,ease.both,me.signal)]);
      good.el.remove();ed.face('cute');
    } else {
      lily.el.remove();
      await Promise.all([good.to({x:0,y:421},380),ed.root.to({x:0,y:325,s:.95},380,ease.both,me.signal)]);
      await me.say('trail-hop');
      me.again=replay(me,['snd-'+id,.12,'like-'+id]);
    }
  }
}

async function beach(ctx,pairs) {
  const {me,put,friend,burst}=ctx, progress=meter(ctx,pairs.length);
  const ed=friend('Ed',0,318,.8);
  ed.face('ask');
  for(const [i,{id,other}] of pairs.entries()) {
    sound.prepare(...sound.banksFor(id));
    const row=mix([id,other]).map((w,k)=>choice(ctx,w,at(0,-14,1.15,shell)+card(0,-13,113,106,'#FFFCE6',47)+at(0,-14,.79,picture(w)),k?96:-96,451));
    const clue=async(turn,first)=>{
      const welcome = !i && first ? intro(2,'trail-beach') : [];
      if(welcome.length)await turn.say(...welcome);
      const parts=sound.listening(id,WORDS[id].units,pairs[i].level ?? 1);
      for (const [j,part] of parts.entries()) {
        if (j) await turn.wait(330);
        if (typeof part==='string') await turn.say(part);
        else await turn.live(sound.piece(id,part.from,part.to));
      }
      await turn.wait(240);await turn.say('guess');
    };
    const good=await ask(ctx,row,id,clue,mistake);
    progress(i+1);ed.face('wow');
    good.el.innerHTML=at(0,0,1.1,shell);
    await good.to({x:0,y:450},300,ease.both,me.signal);
    const prize=put(pearl,{y:449,s:0});
    sound.fx('pop'); await prize.to({s:1,y:426},360,ease.back,me.signal);
    burst(0,410,STAR,6);ed.face('joy');
    await me.say('w-'+id);
    if(i<pairs.length-1){ prize.el.remove();good.el.remove();ed.face('ask'); }
    else {
      await me.say('trail-treasure');
      me.again=replay(me,['w-'+id]);
    }
  }
}

async function train(ctx,id) {
  const {me,put,friend,burst}=ctx, units=WORDS[id].units;
  const ed=friend('Ed',-116,273,.54,-1);
  const loco=put(engine,{x:-134,y:337,s:.87});
  ed.face('happy');
  const cars=units.map((u,i)=>put(wagon,{x:-32+i*90,y:337}));
  const letters=[];
  for (const [i,u] of units.entries()) {
    const car=cars[i];
    car.el.insertAdjacentHTML('beforeend',at(0,-43,.4,STAR));
    const other=partner(game.state.abc.on,soundOf(u));
    const options=mix([u,other].filter(Boolean)).map((l,k)=>choice(ctx,l,card(0,5,118,118,'#B57236')+card(0,0,117,116,'#FFE6A2')+print(l,0,20,81),k?80:-80,466));
    const good=await ask(ctx,options,u,async(turn,first)=>{
      if(!i && first)await turn.say(...intro(3,'trail-train'),'w-'+id,.18);
      await turn.say('which',.18,'snd-'+soundOf(u));
    },soundMistake);
    sound.fx('hop');
    await good.to({x:car.x,y:car.y-43,s:.55},430,ease.both,me.signal);
    good.el.remove();
    car.el.innerHTML=wagon+print(u,0,-25,58);
    letters.push(u); burst(car.x,car.y-38,confetti,7);
    await me.say('snd-'+soundOf(u));
  }
  const name=put(card(0,0,280,105)+print(letters.join(''),0,22,77),{y:471,s:.2});
  name.to({s:1},380,ease.back,me.signal);
  await me.say('w-'+id);
  ed.face('joy');
  const train=[loco,ed.root,...cars], start=train.map(t=>t.x);
  for(let i=0;i<3;i++){
    const puff=put('<circle r="13" fill="#FFFDF4" stroke="#CBD8EB" stroke-width="2"/>',{x:-166,y:253,s:.35});
    puff.to({x:-165+22*i,y:193-22*i,s:1+i*.3,o:0},1150+i*200,ease.out,me.signal);
  }
  await me.say('trail-train-end');
  if(!stage.still) {
    const d=stage.W/2+230;
    await tween(1520,p=>train.forEach((t,i)=>t.set({x:start[i]-p*d})),ease.in,me.signal);
    train.forEach((t,i)=>t.set({x:start[i]+d}));
    await Promise.all(train.map((t,i)=>t.to({x:start[i]},1150,ease.out,me.signal)));
  }
  me.again=replay(me,['w-'+id]);
}

async function mail(ctx,pairs) {
  const {put,me,friend,burst}=ctx,progress=meter(ctx,pairs.length);
  const ed=friend('Ed',-118,288,.55);ed.face('cute');
  for(const [i,{id,other}] of pairs.entries()){
    const font=Math.min(55,186/(id.length+(id.includes('m')?.65:0)));
    const note=put(at(0,0,1.26,envelope)+card(0,0,156,72,'#FFFDEF',10)+print(id,0,font*.28,font),{x:18,y:222});
    let busy=false;
    const row=mix([id,other]).map((w,k)=>choice(ctx,w,house(k?'#FE865C':'#52A5EB',w),k?94:-94,447));
    me.tap(note,()=>{ if(!busy){ if(ctx.result)ctx.result.helped=true; me.say('w-'+id); } },{label:'Hear '+id});
    note.el.classList.add('tapme');
    const good=await ask(ctx,row,id,async(turn,first)=>{
      if(i) return turn.say('what-2');
      if(first) await turn.say(...intro(5,'trail-mail'),'trail-address');
      else { turn.point(note.x,note.y+offset()+35,1);await turn.say('trail-hint'); }
    },mistake);
    busy=true;progress(i+1);ed.face('happy');
    await note.to({x:good.x,y:good.y-63,r:-7,s:.32},540,ease.both,me.signal);
    await note.to({sy:0},200,ease.in,me.signal);
    note.el.remove();burst(good.x,good.y-58,STAR,8);
    await me.say('w-'+id);
    if(i<pairs.length-1){good.el.remove();ed.face('cute');}
    else {
      const word=put(card(0,0,173,82)+print(id,0,font*.28,font),{x:18,y:225,s:.1});
      word.to({s:1},300,ease.back,me.signal);
      me.again=replay(me,['w-'+id]);
    }
  }
}

async function picnic(ctx,words) {
  const {put,friend,me,burst}=ctx;
  const cast={mom:friend('mom',-126,382,.81),Ed:friend('Ed',-3,392,.62),dad:friend('dad',124,382,.87,-1)};
  for(const d of Object.values(cast))d.face('cute');
  const positions=[-116,0,116], displayed=words.map((w,i)=>i===0?w[0].toUpperCase()+w.slice(1):i===2?w+'.':w);
  const row=words.map((id,i)=>choice(ctx,id,card(0,0,111,86)+print(displayed[i],0,13,43),positions[i],495));

  const plate=put(at(0,0,1.3,apple),{x:cast[words[0]].root.x,y:413});
  for (const [i,id] of words.entries()) {
    const current=row[i], pass=gate();
    const turnOn=turn=>{
      turn.point(current.x,offset()+current.y+14,2);
      return turn.say(i?'next':'touch');
    };
    const invite=async(first=false)=>{
      const t=me.turn();t.again=()=>invite();
      if(first) {
        if(i===0) await t.say('trail-picnic');
        // Let a child follow the highlight without a voice between words.
        await t.wait(i ? 2500 : 1200);
      }
      await turnOn(t); t.remind(()=>turnOn(t),5);
    };
    let won=false;
    document.body.dataset.answer=id;
    current.el.classList.add('reading');
    // Read left to right. An out-of-order tap points back to the next word.
    const handlers=new AbortController();
    me.after(()=>handlers.abort());
    for(const t of row){
      t.el.classList.add('trail-choice','tapme');
      const handler=()=>{
        if(won)return;
        if(t!==current){invite();return;}
        won=true;pass.open();
      };
      t.el.setAttribute('aria-label',t.key);
      t.el.setAttribute('role','button');t.el.setAttribute('tabindex','0');
      const armed=nap(380);
      const hit=()=>handler();
      pressCard(t.el,hit,{ready:armed,signal:handlers.signal});
    }
    invite(true);await pass;
    handlers.abort(); me.turn(); sound.hush();
    delete document.body.dataset.answer;
    for(const t of row){t.el.classList.remove('trail-choice','tapme');for(const k of ['aria-label','role','tabindex']) t.el.removeAttribute(k);}
    current.el.classList.remove('reading');current.el.classList.add('read');
    current.to({s:1.09},140,ease.out,me.signal).then(()=>current.to({s:1},160,ease.in,me.signal));
    if(cast[id])cast[id].face('happy');
    await me.say(.08,'w-'+id);
  }
  const [a,,b]=words, source=cast[a], eater=cast[b];
  const line=a==='dad'&&b==='Ed'?['p-dadfeeds']:a==='Ed'&&b==='dad'?['p-edfeeds']:['trail-'+a+'-'+b];
  await me.say(...line);
  const guests = Object.entries(cast).map(([key,d])=>{
    d.face('cute');
    const t=put('<rect x="-60" y="-83" width="120" height="191" rx="35" fill="transparent"/>',
      {x:d.root.x,y:318});
    t.key=key; return t;
  });
  await ask(ctx,guests,b,(turn,first)=>turn.say(...(first?[]:line),'trail-who'),
    (turn,key)=>turn.say('w-'+key));
  guests.forEach(t=>t.el.remove());
  eater.face('bite');
  const x=plate.x, y=plate.y, endX=eater.root.x+45*eater.root.s*eater.root.sx, endY=eater.root.y-eater.root.s*101;
  await tween(820,p=>plate.set({x:x+(endX-x)*p,y:y+(endY-y)*p-290*p*(1-p),s:1-.52*p}),ease.both,me.signal);
  plate.el.remove();eater.face('eat');sound.fx('munch');burst(endX,endY,confetti,7);
  await me.wait(500);eater.face('joy');source.face('joy');
  await me.say('trail-snack');me.again=replay(me,line);
}
