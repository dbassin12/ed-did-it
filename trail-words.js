// Trail visits are independent of the reading assessment. New readers can play
// with the starter letters before their first lesson. Prefer words from the shelf.
import { sameSound, alike, readable, found } from './brain.js';
import { ORDER, WORDS } from './words.js';

export const names = ['Lily Pond', 'Treasure Beach', 'Word Train', 'Firefly Forest', 'Mail Run', 'Family Picnic'];
export const code = 'ed-did-it-trail';
const runs = new Map();
export function score(begun) {
  let raw;
  try { raw = JSON.parse(localStorage.getItem(code)); } catch { /* private window */ }
  if (raw?.begun !== begun) return runs.get(begun) ?? { begun, done: [] };
  const done = names.map((_,i) => i + 1).filter(n => Array.isArray(raw.done) && raw.done.includes(n));
  return { begun, done };
}
export function finish(begun, n) {
  const s = score(begun);
  if (!s.done.includes(n)) s.done.push(n);
  s.done.sort((a,b) => a-b);
  runs.set(begun, s);
  try { localStorage.setItem(code, JSON.stringify(s)); } catch { /* keep this session */ }
  return s;
}

export const mix = list => {
  const result = [...list];
  for (let i=result.length-1; i>0; i--) {
    const k = Math.floor(Math.random()*(i+1));
    [result[i], result[k]] = [result[k], result[i]];
  }
  return result;
};
const previous = {};
const choose = (key,pool) => {
  const other = pool.filter(w => w !== previous[key]);
  return previous[key] = mix(other.length ? other : pool)[0];
};
const scenes = ['bed','bag','egg','cab','dad','mom','bib','kid','leg','bell','lid','jam','milk','hen','fan','can','dog','log','cap','frog','crab','rock','sled','hat','cat','jet','bus','duck','truck','sun','van','vet','wig','box','fox','yak','zip'];
const guess = ['bed','bag','cab','dad','mom','bell','jam','hen','fan','can','dog','log','rock','hat','cat','jet','bus','sun','van','box','fox'];
const easy = ['bed','bag','dad','cab','egg','Ed','fed'];
const familiar = (state,list) => {
  const available = list.filter(x => readable(state,x));
  const known = available.filter(x => state.got[x]);
  return known.length >= 2 ? known : [...new Set([...known,...available.filter(x=>easy.includes(x)),...available])];
};

export function partner(abc,letter) {
  const other = abc.filter(x => x!==letter && !sameSound(x,letter));
  const different = other.filter(x => !alike(x,letter));
  return mix(different.length ? different : other)[0];
}

export function plan(state, n) {
  const abc = state.abc.on;
  const wordPool = found(state).filter(w => readable(state,w));
  if (n === 1) {
    const pairs = mix(abc).map(id=>({id,other:partner(abc,id)})).filter(pair=>pair.other);
    return pairs.slice(0,3);
  }
  if (n === 2 || n === 5) {
    // Beach is listening only, so even a child who knows just one letter can play.
    const pool = n === 2 ? guess : familiar(state,scenes);
    const list = mix(pool);
    if (list.length<2) return [];
    if (list[0] === previous[n]) list.push(list.shift());
    previous[n] = list[0];
    return list.slice(0,2).map((id,i)=>({id,other:list[(i+2)%list.length]===id ? list[1-i] : list[(i+2)%list.length]}));
  }
  if (n === 3) {
    const works = w => WORDS[w].units.length <= 3 && WORDS[w].units.every(u => u.length===1);
    const learned = wordPool.filter(works), pool = ORDER.filter(w => works(w) && readable(state,w));
    const starter = pool.filter(w => easy.includes(w));
    return choose(n, learned.length>=2 ? learned : starter.length ? starter : pool);
  }
  if (n === 4) return choose(n,abc);
  if (n === 6) {
    // Read one little sentence together. Take turns being the one who eats.
    const who = choose(n, ['mom','dad','Ed']);
    const guest = mix(['mom','dad','Ed'].filter(w=>w!==who))[0];
    return [who,'fed',guest];
  }
}
