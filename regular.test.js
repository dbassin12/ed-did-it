import test from 'node:test';
import assert from 'node:assert/strict';
import { after, canBuild, clash, found, fresh, isStar, morning, readable, record, revive, sameSound } from './brain.js';
import { regular, completed } from './regular.js';
import { ALPHABET, ORDER, WORDS } from './words.js';

const dice = seed => () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
const fixture = (visits=1) => {
  let state = fresh(111);
  for (const id of state.abc.on) state=record(state,{kind:'trace',id});
  for (const id of ['Ed','fed','bed','dad','bad','bag','dad','dad','dad']) state=record(state,{kind:'word',id});
  state=record(state,{kind:'page',id:'dadfeeds'});
  return {...state,visits};
};

function check(trip,s) {
  const {stage,lesson,credit} = trip;
  assert.ok(lesson.length>0);
  if ([1,2,5].includes(stage)) {
    assert.equal(lesson.length,1,'a mini-round is a single question');
    const [{id,other}] = lesson;
    assert.notEqual(id,other);
    if(stage===1) {
      assert.ok(s.abc.on.includes(id) && s.abc.on.includes(other) && !sameSound(id,other));
    } else {
      assert.ok(WORDS[id] && WORDS[other] && !clash(id,other));
      if(stage===5)assert.ok([id,other].every(w=>s.got[w] && readable(s,w)));
      if(stage===2)assert.ok(WORDS[id].talk && WORDS[other].talk);
    }
  }
  if(stage===3)assert.ok(s.got[lesson] && canBuild(s,lesson) && WORDS[lesson].units.length<=3);
  if(stage===4)assert.ok(s.abc.on.includes(lesson));
  if(stage===6) {
    assert.notEqual(lesson[0],lesson[2]);
    assert.ok(lesson.every(w=>s.got[w] && readable(s,w)));
    assert.equal(credit,undefined);
  }
}

function play(state,days,rng) {
  const routes=[];
  for(let i=0;i<days;i++){
    let day=morning();
    const route=[];
    for(let k=0;;k++){
      assert.ok(k<10,'session did not end: '+route.join());
      const before=JSON.stringify(state);
      const step=regular(state,day,{rng});
      assert.equal(JSON.stringify(state),before);
      if(step.kind==='outing'){
        for(const trip of step.choices)check(trip,state);
        const trip=step.choices[Math.floor(rng()*step.choices.length)];
        route.push(trip.stage);
        ({state,day}=completed(state,day,trip));
      }else{
        route.push(step.balloons?'balloons':step.cookies?'cookies':step.kind);
        if(step.letter)state=record(state,{kind:step.trace?'trace':'dig',id:step.letter});
        const isNew=step.kind==='word'&&!state.got[step.id];
        if(isNew)assert.ok(!step.balloons);
        state=record(state,{...step,helped:step.kind==='word'&&!step.own});
        day=after(day,step,isNew);
        if(step.kind==='night')break;
      }
    }
    for(let k=1;k<route.length;k++){
      assert.notEqual(route[k],route[k-1],route.join());
      assert.ok(!(route[k]=== 'balloons' && route[k-1]===3),route.join());
    }
    assert.ok(day.words.length<=3);
    assert.equal(new Set(day.words).size,day.words.length);
    const loaded=revive(JSON.parse(JSON.stringify(state)));
    // The existing v1 reader caps the listening difficulty counter at 99.
    assert.deepEqual(loaded,{...state,talk:Math.min(99,state.talk)});
    state=loaded;
    routes.push(route);
  }
  return {state,routes};
}

test('real lessons rotate all six activities, preserve the book and reach Z after reloads',()=>{
  const {state,routes}=play(fresh(),360,dice(19));
  assert.deepEqual(routes[0],['word',1,'word',2,'word','night']);
  const seen=new Set(routes.slice(0,12).flat());
  for(const kind of [1,2,3,4,5,6,'talk','signs','cookies','balloons','page'])assert.ok(seen.has(kind),String(kind));
  assert.deepEqual(state.abc.on,ALPHABET);
  assert.deepEqual(found(state),ORDER);
  assert.ok(state.read.dadfeeds);
  for(let i=1;i<routes.length;i++)assert.notDeepEqual(routes[i],routes[i-1]);
});

test('old saves offer picture choices, skip abandoned activities and keep independent reading credit',()=>{
  const s=fixture(),day=morning(),rng=dice(44),copy=structuredClone(s);
  const {choices}=regular(s,day,{rng});
  assert.deepEqual(choices.map(t=>t.stage),[1,4]);
  assert.deepEqual(s,copy);
  assert.deepEqual(day,morning());
  for(const trip of choices){
    const {state,day:next}=completed(s,day,trip);
    assert.equal(state.step,s.step+1);
    for(const k of ['begun','got','read','abc','due','recent','visits'])assert.deepEqual(state[k],s[k]);
    assert.ok(isStar(state,'dad'));
    assert.equal(regular(state,next,{rng}).kind,'word');
  }
  assert.deepEqual(s,copy);
});

test('a missed sound returns in a different activity without adding another round',()=>{
  const state=fixture(2),rng=dice(3);
  const day={...morning(),words:['bed'],retry:'b',stops:[1],pauseAt:0};
  const [retry]=regular(state,day,{rng}).choices;
  assert.equal(retry.stage,4);
  assert.equal(retry.lesson,'b');
  const afterRetry=completed(state,day,retry);
  assert.equal(afterRetry.day.retry,null);
  assert.equal(regular(afterRetry.state,afterRetry.day,{rng}).kind,'word');
  const trip={stage:3,lesson:'dad',credit:{kind:'word',id:'dad',balloons:true}};
  const missed=completed(state,morning(),trip,{missed:'d',wrong:['b']});
  assert.equal(missed.state.got.dad.s,state.got.dad.s);
  assert.ok(missed.state.due.some(entry=>entry.id==='dad'));
  assert.equal(missed.day.retry,'d');
  assert.ok(isStar(missed.state,'dad'));
  assert.deepEqual(completed(state,morning(),{stage:6}).state,state);
});

test('custom alphabets, few known words and a tough day still have a short ending',()=>{
  for(const on of [['a'],['d','e'],['b','d'],['a','d'],['a','b','d','e'],['c','k','q']]){
    const s={...fixture(),abc:{at:44,on}};
    play(s,9,dice(31));
  }
  const s={...fixture(),recent:[0,0,0,0]};
  const day={...morning(),words:['Ed','fed']};
  assert.ok(['page','night'].includes(regular(s,day).kind));
});
