// The reading planner chooses words and earned progress. Between readings,
// offer short variations on the same skills, using the current sitting only.
// This module never writes to storage or reads the free-play map score.
import { after, canBuild, clash, found, next, readable, record, talkStep, wordStep } from './brain.js';
import { partner } from './trail-words.js';
import { WORDS, lettersIn } from './words.js';

const used = (day, stage) => day.stops?.includes(stage);
const eligible = (s, day) => found(s).filter(id => readable(s,id) &&
  !day.words.includes(id) && id !== day.preview && id !== day.sign && id !== day.listened)
  .sort((a,b) => s.got[a].s - s.got[b].s || s.got[a].at - s.got[b].at);

function letterGame(s, day, stage, rng) {
  const seen = new Set(found(s).flatMap(lettersIn));
  const pool = s.abc.on.filter(l => seen.has(l) || s.dug[l]);
  const rank = l => s.dug[l]?.s ?? 1;
  const least = Math.min(...pool.map(rank));
  const focus = pool.filter(l => rank(l) === least);
  const id = s.abc.on.includes(day.retry) ? day.retry : focus[Math.floor(rng()*focus.length)] ?? s.abc.on[0];
  if (stage === 1) {
    const other = partner(s.abc.on,id);
    if (other) return { stage, lesson:[{id,other}], credit:{kind:'dig',id} };
  }
  return { stage:4, lesson:id, credit:{kind:'trace',id} };
}

function picnic(s, rng) {
  const guests = ['Ed','dad','mom'].filter(id=>s.got[id] && readable(s,id));
  if (!s.got.fed || !readable(s,'fed') || guests.length < 2) return null;
  const a = guests.splice(Math.floor(rng()*guests.length),1)[0];
  return { stage:6, lesson:[a,'fed',guests[Math.floor(rng()*guests.length)]] };
}
function delivery(s, day, target) {
  const known = eligible(s, day);
  const id = target ?? known[0];
  const other = known.find(w=>w!==id && !clash(id,w));
  return other && { stage:5, lesson:[{id,other}] };
}
function train(s, day, skip) {
  const id = eligible(s,day).find(w=>w!==skip && WORDS[w].units.length<=3 && canBuild(s,w));
  return id && { stage:3, lesson:id };
}
function beach(step) {
  const {id,level,options} = step;
  return {stage:2,lesson:[{id,other:options.find(w=>w!==id),level}],credit:step};
}

// Build one or two picture choices. Only a completed game consumes the slot.
function between(s, day, step, rng) {
  const pond = () => letterGame(s,day,1,rng), forest = () => letterGame(s,day,4,rng);
  if (day.words.length) {
    if (s.visits===0 && day.words.length===2) return [beach(talkStep(s,{rng,skip:day}))];
    return [used(day,1) || day.retry ? forest() : pond()];
  }
  const route = s.visits % 6;
  const ride = () => train(s,day,step.id);
  if (route===1 || route===4) {
    const left = route===1 ? pond() : forest();
    const right = route===1 ? forest() : ride() || pond();
    return left.stage===right.stage ? [left] : [left,right];
  }
  if (route===2) return [ride() || pond()];
  if (route===3) {
    const target = eligible(s,day).find(w=>w!==step.id);
    return [(target && delivery(s,day,target)) || pond()];
  }
  if (route===5) return [picnic(s,rng) || pond()];
  return [forest()];
}

export function regular(s,day,{rng=Math.random}={}) {
  const step = next(s,day,{rng});
  const n = day.words.length;
  if (step.kind==='word' && day.pauseAt!==n && (n || s.visits)) {
    return {kind:'outing', choices:between(s,day,step,rng)};
  }
  // Revisit a missed sound with a different action, without extending the day.
  if (step.kind==='signs' && s.abc.on.includes(day.retry)) {
    const retry = letterGame(s,day,used(day,4)?1:4,rng);
    return {kind:'outing',choices:[{...retry,skipSign:true}]};
  }
  if (step.kind==='talk' && s.visits%3!==0) {
    return {kind:'outing',choices:[beach(step)]};
  }
  if (step.kind==='signs') {
    const family = s.visits%6===1 && !used(day,6) && picnic(s,rng);
    const mail = s.visits%3===2 && !used(day,5) && delivery(s,day,step.id);
    if (family) return {kind:'outing',choices:[{...family, skipSign:true}]};
    if (mail) return {kind:'outing',choices:[{...mail, credit:step}]};
  }
  // Don't follow train cars immediately with another sound-by-sound build.
  if (step.balloons && !n && used(day,3)) return wordStep(s,step.id,day,{rng});
  if (step.balloons && !used(day,3) && (n>0 || s.visits%2===0) &&
      WORDS[step.id].units.length<=3) {
    return {kind:'outing',choices:[{stage:3,lesson:step.id,credit:step}]};
  }
  return step;
}

export function completed(s, day, trip, {wrong=[],missed=null,helped=false}={}) {
  const {stage,credit} = trip;
  let state=s, today=day;
  if (credit) {
    // A guided build is never an independent reading. A hint or a missed
    // sound on the train schedules a review, just as it does with balloons.
    const guided = stage===3 || stage===5;
    state = record(s, {...credit, wrong: stage===1 ? [] : wrong, helped:guided || helped || !!missed,
      missedSound:guided && (wrong.length>0 || helped)});
    today = after(day,credit,false);
  }
  const preview = !credit && stage===3 ? trip.lesson :
    !credit && stage===5 ? trip.lesson[0].id : day.preview;
  return { state, day:{...today, preview, pauseAt:day.words.length, stops:[...(day.stops||[]),stage],
    retry:missed ?? (stage===1 || stage===4 ? null : day.retry),
    signed:today.signed || !!trip.skipSign} };
}
