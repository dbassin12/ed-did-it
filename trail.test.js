import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fresh, readable, record, sameSound, alike } from './brain.js';
import { ALPHABET, WORDS, soundOf } from './words.js';
import { names, partner, plan, score, finish, code } from './trail-words.js';
import { scenery } from './scenery.js';

const {cuts,slow} = JSON.parse(readFileSync(new URL('./voice/index.json',import.meta.url)));
test('six different stops with narrated directions and the six possible picnic sentences',()=>{
  assert.equal(new Set(names).size,6);
  assert.equal(new Set(names.map((_,i)=>scenery(i+1))).size,6);
  for(const key of ['map','map-again','pond','hop','beach','treasure','train','train-end','forest','mail','address','hint','picnic','who','snack','all']) {
    assert.equal(cuts['trail-'+key][0],'trail');
  }
  for(const key of ['p-edfeeds','p-dadfeeds','trail-Ed-mom','trail-dad-mom','trail-mom-dad','trail-mom-Ed'])assert.ok(cuts[key]);
});

test('new players can visit every place before their first lesson',()=>{
  const s=fresh();
  for(let i=1;i<=6;i++)assert.ok(plan(s,i).length);
  assert.deepEqual(s,fresh());
});

test('pairs differ, sounds exist and the trail follows the active alphabet',()=>{
  for(const letters of ['abcdefgh','ade','e','ckq','dgba',ALPHABET.join('')]){
    const s={...fresh(),abc:{at:1,on:[...letters]}};
    for(let k=0;k<30;k++){
      for(const {id,other} of plan(s,1)){
        assert.ok(letters.includes(id) && letters.includes(other));
        assert.notEqual(id,other);assert.ok(!sameSound(id,other));
      }
      for(const {id,other} of plan(s,2)){
        assert.notEqual(id,other);
        assert.ok(WORDS[id].talk && slow[id] && cuts['w-'+other]);
      }
      const train=plan(s,3);
      if(train){
        assert.ok(readable(s,train));
        for(const u of WORDS[train].units) assert.ok(u.length===1 && cuts['snd-'+soundOf(u)]);
      }
      assert.ok(letters.includes(plan(s,4)));
      for(const {id,other} of plan(s,5)) {
        assert.ok(readable(s,id)&&readable(s,other));assert.notEqual(id,other);
      }
      const [a,v,b]=plan(s,6);
      assert.notEqual(a,b);assert.equal(v,'fed');
    }
  }
});

test('returning readers get familiar train and mail words',()=>{
  let s=fresh();
  for(const id of ['dad','bed','bag'])s=record(s,{kind:'word',id});
  for(let i=0;i<10;i++){
    assert.ok(s.got[plan(s,3)]);
    for(const {id,other} of plan(s,5))assert.ok(s.got[id]&&s.got[other]);
  }
});

test('finishing a stage only writes its own score and never duplicates a star',()=>{
  const values = new Map([['ed-did-it','test save'],['ed-did-it-old','test backup']]);
  const prev=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>values.get(k)??null,setItem:(k,v)=>{assert.equal(k,code);values.set(k,v)}
  }});
  try{
    values.set(code,'bad data');assert.deepEqual(score(6).done,[]);
    finish(6,5);finish(6,5);finish(6,2);
    assert.deepEqual(score(6),{begun:6,done:[2,5]});
    assert.deepEqual(score(7).done,[]);
    assert.equal(values.get('ed-did-it'),'test save');
    assert.equal(values.get('ed-did-it-old'),'test backup');
  }finally{
    if(prev) Object.defineProperty(globalThis,'localStorage',prev);
    else delete globalThis.localStorage;
  }
});


test('train and pond use distinct sounds and prefer visually distinct letters',()=>{
  for(const letter of ALPHABET) {
    const other=partner(ALPHABET,letter);
    assert.ok(other && letter!==other && !sameSound(letter,other) && !alike(letter,other));
  }
  assert.equal(partner(['c','k'],'c'),undefined);
});
