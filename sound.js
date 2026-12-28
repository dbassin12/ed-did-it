import { soundOf } from './words.js';
// All the sound. The recordings are a few MP3s, cut up by voice/index.json. `cuts` are ordinary clips. `slow` are words in slow motion ("bbbeeed") with
// marks where every sound starts and ends, so it can follow a finger along the letters. The effects are made here from tones and noise.

let ctx, voiceBus, fxBus, ear, cuts = {}, slow = {}, speaking = null, sliding = null, asleep = false;
const files = new Map();    // the MP3s as downloaded (small)
const decoded = new Map();  // unpacked (big), the least recently used first
const KEEP = 6;

// no-cache: always ask whether a file is still the newest. Old recordings with a new index would say the wrong things.
export async function loadIndex() { const r = await fetch('voice/index.json?v=trail1', { cache: 'no-cache' }); if (!r.ok) throw new Error(`voice index: ${r.status}`); ({ cuts, slow } = await r.json()); }
/** The names of all the voice files. */
export const banks = () => [...new Set([...Object.values(cuts), ...Object.values(slow)].map(([name]) => name))];
/** Downloads one voice file, so its lines can play without a wait later. */
export function fetchBank(name) {
  if (!files.has(name)) files.set(name, fetch(`voice/${name}.mp3`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(`voice ${name}: ${r.status}`); return r.arrayBuffer(); }).catch((e) => { files.delete(name); throw e; }));
  return files.get(name);
}
function bank(name) {
  if (decoded.has(name)) { const b = decoded.get(name); decoded.delete(name); decoded.set(name, b); return b; }
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const b = fetchBank(name).then((raw) => new Promise((yes, no) => { const p = new Offline(1, 44100, 44100).decodeAudioData(raw.slice(0), yes, no); p?.then?.(yes, no); })).then(settle);
  b.catch(() => decoded.delete(name)); decoded.set(name, b);
  for (const k of decoded.keys()) { if (decoded.size <= KEEP) break; if (!['mo', 'abc', 'words'].includes(k)) decoded.delete(k); }
  return b;
}
/** Unpacking an MP3 adds a few hundredths of a second of silence, and not every browser adds the same. So each file starts with a click, never played, at
 *  exactly 0.1 seconds: where it turns up tells how late everything in the file is. */
function settle(buffer) { const d = buffer.getChannelData(0); let at = 0; for (let i = 0; i < buffer.sampleRate * 0.3; i++) if (Math.abs(d[i]) > Math.abs(d[at])) at = i; buffer.late = at / buffer.sampleRate - 0.1; return buffer; }
/** Gets these files ready to play at once. */
export const prepare = (...names) => Promise.all(names.map((n) => bank(n).catch(() => {})));
export const has = (id) => id in cuts;
/** Which files hold these clips. */
export const banksFor = (...ids) => [...new Set(ids.map((id) => (cuts[id] ?? slow[id])?.[0]).filter(Boolean))];

// An iPhone mutes a web page's sounds when its ring switch is off, unless an ordinary recording is playing too. So on iPhones and iPads a
// silent one plays along while the game is on screen. (navigator.audioSession would do it as well, but not for a page inside another page.)
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const quiet = apple ? new Audio('voice/quiet.mp3') : null;
if (quiet) { quiet.loop = true; quiet.preload = 'auto'; quiet.disableRemotePlayback = true; }

/** Phones only allow sound after a touch, so every touch calls this. */
export function unlock() {
  if (quiet?.paused) quiet.play().catch(() => {}); // refused or cut short: the next touch tries again
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1.15; voiceBus.connect(out); ear = ctx.createAnalyser(); ear.fftSize = 512; voiceBus.connect(ear);
    fxBus = ctx.createGain(); fxBus.gain.value = 0.38; fxBus.connect(out);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
/** The page has gone out of sight (another app, a locked phone): the sound stops where it is, and `wake` carries on from there. */
export const pause = () => { asleep = true; if (speaking) arm(speaking); quiet?.pause(); if (ctx?.state === 'running') ctx.suspend().catch(() => {}); };
export const wake = () => { asleep = false; if (speaking) arm(speaking); };
/** How loud the voice is right now, 0 to about 1, for moving mouths. */
let wave; export function loudness() {
  if (!ear || !(speaking || sliding)) return 0; wave ??= new Uint8Array(ear.fftSize); ear.getByteTimeDomainData(wave);
  let sum = 0; for (const v of wave) sum += (v - 128) ** 2; return Math.min(1, Math.sqrt(sum / wave.length) / 26);
}
/** How long a line runs: a list of recordings, with pauses in seconds between them. */
export const seconds = (line) => line.reduce((sum, p) => sum + (typeof p === 'number' ? p : cuts[p]?.[2] ?? 1), 0);

export function hush() { if (speaking) { const s = speaking; speaking = null; s.cancelled = true; silence(s); } sliding?.stop(); }
function silence(s) { s.timers.forEach(clearTimeout); if (s.gain) { s.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); for (const node of s.nodes) try { node.stop(ctx.currentTime + 0.12); } catch { /* already over */ } } }
/** Sets the timers that belong to a line. They go by the sound's own clock, which stands still while the page is out of sight. */
function arm(s) { s.timers.forEach(clearTimeout); s.timers = asleep ? [] : s.marks.map(([when, fn]) => setTimeout(fn, Math.max(0, when - ctx.currentTime) * 1000)); }

/** Says one line, a list of recordings with pauses in seconds between them, and resolves when it is over. A line that gets cut off never resolves, so
 *  whatever was waiting on it stops there too. `after` is a breath of silence before it starts. `heard(i)` is called as the i-th recording begins. */
export function say(line, after = 0, heard = () => {}) {
  hush(); const me = speaking = { cancelled: false, nodes: [], marks: [], timers: [] }, clips = line.filter((p) => typeof p !== 'number');
  return new Promise((done) => {
    const over = () => { me.timers.forEach(clearTimeout); if (!me.cancelled) { me.cancelled = true; if (speaking === me) speaking = null; done(); } };
    if (!ctx || clips.some((c) => !cuts[c])) { if (ctx) console.warn('No recording for', clips.filter((c) => !cuts[c])); clips.forEach((c, i) => heard(i)); setTimeout(over, 900); return; }
    const late = new Promise((_, no) => { setTimeout(() => no(new Error('slow')), 5000); });
    Promise.race([Promise.all(clips.map((c) => bank(cuts[c][0]))), late]).then((buffers) => {
      if (me.cancelled) return;
      me.gain = ctx.createGain(); me.gain.connect(voiceBus); let when = ctx.currentTime + 0.02 + after, i = 0;
      for (const p of line) {
        if (typeof p === 'number') { when += p; continue; }
        const [, from, long] = cuts[p], node = ctx.createBufferSource(), n = i; node.buffer = buffers[i++]; node.connect(me.gain); node.start(when, from + node.buffer.late, long); me.nodes.push(node); me.marks.push([when, () => heard(n)]); when += long;
      }
      me.nodes.at(-1).onended = over; me.marks.push([when + 2, () => { silence(me); over(); }]); arm(me); // the last one: if the phone never says the line is over, carry on without it
    }, () => { clips.forEach((c, k) => heard(k)); setTimeout(over, 900); }); // no sound to be had: keep the game moving
  });
}

/** A word in slow motion, played by a finger. The recording just runs on while the finger does. `enter(i)` lets it go as far as the end of the i-th sound, and
 *  if the finger stays there, it dies away. `flow` lets it run on into the next one, for a finger that is on its way there. Nothing is ever repeated to fill the time, because that sounds like a robot. */
export async function slider(word) {
  const [name, start, long, marks = []] = slow[word] ?? [], buffer = name && (await bank(name).catch(() => null)), base = start + (buffer?.late ?? 0), last = marks.length - 1;
  let node = null, gain = null, at = -1, ahead = -1, alone = 0, single = null, from = 0, t0 = 0, upto = 0; // it plays from here, since then, as far as this
  const now = () => (node ? from + Math.max(0, ctx.currentTime - t0) : upto), runs = () => Boolean(node) && now() < upto;
  const drop = (ms = 0.08) => { if (!node) return; const t = ctx.currentTime, v = gain.gain.value; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(v, t); gain.gain.linearRampToValueAtTime(0.0001, t + ms); try { node.stop(t + ms + 0.02); } catch { /* already over */ } node = null; upto = 0; };
  /** It may go on to here, and dies away just before. */
  const until = (to) => { const t = ctx.currentTime, v = gain.gain.value, end = t0 + to - from, soft = to < long ? 0.12 : 0.01; upto = to; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(v, t); gain.gain.linearRampToValueAtTime(1, t + 0.02); gain.gain.setValueAtTime(1, Math.max(t + 0.021, end - soft)); gain.gain.linearRampToValueAtTime(0.0001, Math.max(t + 0.03, end)); };
  const play = (a, to) => { if (!ctx || !buffer) return; drop(0.03); from = a; t0 = ctx.currentTime + 0.005; node = ctx.createBufferSource(); gain = ctx.createGain(); gain.gain.value = 0.0001; node.buffer = buffer; node.connect(gain); gain.connect(voiceBus); node.start(t0, base + a, Math.max(0.05, long - a)); until(to); };
  const before = (i) => (i === 0 ? 0 : marks[i - 1].go ?? marks[i - 1].at); // where the i-th sound is picked up: at the end of the one before. A quick one like B is said together with the next: "beee"
  const quick = (i) => i < last && marks[i].go == null, end = (i) => (i === last ? long : marks[i].go ?? marks[i].at);
  const me = {
    /** How many seconds the sound he is at still needs. */
    get left() { return runs() && marks[at] ? Math.max(0, end(at) - now()) : 0; }, get at() { return at; }, count: marks.length,
    enter(i, only) { // `only` is the recording of just this letter's sound
      if (speaking) hush(); clearTimeout(alone); single?.(); single = null; const on = sliding === me && at === i - 1; sliding = me; at = i; if (!marks[i]) return; if (!on) ahead = -1; if (ahead >= i && (runs() || ctx.currentTime - (t0 + upto - from) < 0.4)) return; // it is there already
      if (quick(i)) { if (!on) drop(); alone = setTimeout(() => { if (sliding === me && at === i && !runs()) single = blip(only); }, 700); return; } // he rests on a B: he hears it by itself, once
      ahead = i; if (on && runs()) until(end(i)); else play(before(i), end(i));
    },
    flow() { let i = at + 1; while (i < last && quick(i)) i++; if (i > last || ahead >= i || !runs()) return; ahead = i; until(end(i)); },
    /** Resolves when the last sound has died away. */
    end() { clearTimeout(alone); return new Promise((r) => { setTimeout(() => { if (sliding === me) sliding = null; r(); }, (runs() ? upto - now() : 0) * 1000 + 60); }); },
    stop() { clearTimeout(alone); single?.(); single = null; if (ctx) drop(); at = ahead = -1; if (sliding === me) sliding = null; },
  };
  return me;
}
/** Plays one short clip on top of whatever else is going on. Returns what cuts it short. */
export function blip(id, vol = 1) {
  const c = cuts[id]; if (!ctx || !c) return () => {}; const g = ctx.createGain(); let off = false; g.gain.value = vol; g.connect(voiceBus);
  bank(c[0]).then((buffer) => { if (off) return; const n = ctx.createBufferSource(); n.buffer = buffer; n.connect(g); n.start(ctx.currentTime, c[1] + buffer.late, c[2]); }, () => {});
  return () => { off = true; g.gain.setTargetAtTime(0, ctx.currentTime, 0.015); };
}
// Isolate stops with their own recordings. A slice of the blend can be
// nearly silent (65 ms for b) or carry a second b into the following vowel.
// These split points are inside the sustained vowel in the 23 listening words.
export function listening(word, units, level, recording = slow[word]) {
  const clips = units.map(u => 'snd-' + soundOf(u));
  if (level === 2 || !recording || units.length !== 3) return clips;
  const [, , length, marks] = recording;
  const vowel = marks[1].at, span = marks[2].at - vowel;
  if (level === 1) return [clips[0], { from: vowel + .37 * span, to: length }];
  return [{ from: word === 'box' ? .25 : 0, to: vowel + .82 * span }, clips[2]];
}

/** Mo Talk: a word in pieces. Returns them as something `say` can't do: [from, to] inside the slow recording, faded at both ends. */
export async function piece(word, from, to, vol = 1) {
  const [name, base] = slow[word], buffer = await bank(name).catch(() => null); if (!ctx || !buffer) return;
  const t = ctx.currentTime + 0.02, long = to - from, n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buffer; n.connect(g); g.connect(voiceBus);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.setValueAtTime(vol, t + Math.max(0.02, long - 0.09)); g.gain.linearRampToValueAtTime(0.0001, t + long); n.start(t, base + buffer.late + from, long);
  const me = { stop() { try { n.stop(); } catch { /* over */ } if (sliding === me) sliding = null; } }; sliding?.stop(); sliding = me;
  await new Promise((r) => { setTimeout(r, long * 1000 + 20); }); if (sliding === me) sliding = null;
}
export const marksOf = (word) => slow[word]?.[3] ?? [];
export const lengthOf = (word) => slow[word]?.[2] ?? 0;

// ---------- effects ----------
const tone = (freq, when, long, { type = 'sine', vol = 0.3, to = freq, attack = 0.004, wob = 0, rate = 6 } = {}) => {
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + long);
  if (wob) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = rate; d.gain.value = wob; l.connect(d); d.connect(o.frequency); l.start(t); l.stop(t + long + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + long + 0.05);
};
let noiseBuffer;
const hiss = (when, long, { freq = 2000, q = 0.8, vol = 0.4, to = freq, type = 'bandpass', attack = 0.01 } = {}) => {
  if (!noiseBuffer) { noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + when, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noiseBuffer; n.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(attack, long / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  n.connect(f); f.connect(g); g.connect(fxBus); n.start(t, Math.random() * 0.5); n.stop(t + long + 0.05);
};
// A soft wooden-bar note: the main tone, a quiet one two octaves up, and the tap of the mallet.
const bar = (freq, when, vol = 0.34) => { tone(freq, when, 0.7, { vol }); tone(freq * 4, when, 0.16, { vol: vol * 0.3 }); hiss(when, 0.025, { freq: 1800, vol: vol * 0.35 }); };
const thud = (when, vol = 0.8, freq = 110) => { tone(freq, when, 0.22, { vol, to: 42 }); hiss(when, 0.09, { freq: 220, vol: vol * 0.5, type: 'lowpass' }); };
const crumb = (when, vol = 0.4) => hiss(when, 0.05, { freq: 900 + Math.random() * 1600, q: 1.6, vol });

const EFFECTS = {
  tap: () => bar(523, 0, 0.16), right: () => { bar(659, 0); bar(880, 0.11); }, wrong: () => { tone(196, 0, 0.22, { type: 'triangle', vol: 0.3, to: 165 }); hiss(0, 0.04, { freq: 500, vol: 0.2 }); },
  star: () => [784, 988, 1175, 1568].forEach((f, i) => bar(f, i * 0.09, 0.26)), big: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => bar(f, i * 0.12, 0.3)),
  dig: () => { for (let i = 0; i < 9; i++) hiss(i * 0.055, 0.05, { freq: 420 + Math.random() * 700, q: 1.1, vol: 0.55 }); thud(0, 0.3, 90); }, dirt: () => { for (let i = 0; i < 3; i++) hiss(i * 0.03, 0.05, { freq: 400 + Math.random() * 600, q: 1.1, vol: 0.35 }); },
  clunk: () => { thud(0, 0.7, 150); tone(620, 0.01, 0.12, { vol: 0.12, type: 'triangle' }); }, rail: () => { tone(1500 + Math.random() * 200, 0, 0.05, { vol: 0.05, type: 'triangle' }); thud(0, 0.12, 120); },
  pop: () => { tone(320, 0, 0.09, { vol: 0.5, to: 900 }); hiss(0, 0.03, { freq: 2600, vol: 0.4 }); }, bang: () => { hiss(0, 0.16, { freq: 1700, q: 0.4, vol: 1, to: 300 }); thud(0, 0.8, 190); },
  crack: () => { for (const t of [0, 0.05, 0.12]) hiss(t, 0.035, { freq: 3200, q: 2, vol: 0.8 }); }, whoosh: () => hiss(0, 0.45, { freq: 300, to: 1700, vol: 0.4, q: 0.7, attack: 0.12 }), zoom: () => { hiss(0, 0.7, { freq: 2600, to: 260, vol: 0.5, q: 0.8, attack: 0.1 }); tone(240, 0, 0.7, { type: 'sawtooth', vol: 0.07, to: 620 }); },
  boing: () => tone(190, 0, 0.5, { vol: 0.5, to: 420, wob: 60, rate: 17 }), hop: () => tone(260, 0, 0.16, { vol: 0.35, to: 560 }), land: () => thud(0, 0.45, 120), stomp: () => { thud(0, 1, 85); hiss(0.02, 0.2, { freq: 130, type: 'lowpass', vol: 0.8 }); },
  munch: () => { for (let i = 0; i < 4; i++) crumb(i * 0.03, 0.6); thud(0, 0.16, 210); }, gulp: () => { tone(260, 0, 0.12, { vol: 0.5, to: 110 }); tone(150, 0.12, 0.1, { vol: 0.45, to: 330 }); }, burp: () => tone(118, 0, 0.42, { type: 'sawtooth', vol: 0.32, to: 74, wob: 22, rate: 31 }),
  snore: () => { hiss(0, 0.9, { freq: 260, to: 480, q: 3, vol: 0.3, attack: 0.5 }); tone(74, 0.1, 0.7, { type: 'sawtooth', vol: 0.05, wob: 8, rate: 24, attack: 0.3 }); tone(880, 1.15, 0.5, { vol: 0.07, to: 560, attack: 0.1 }); },
  honk: () => { for (const t of [0, 0.22]) { tone(392, t, 0.15, { type: 'square', vol: 0.13 }); tone(494, t, 0.15, { type: 'square', vol: 0.11 }); } }, squeak: () => tone(900, 0, 0.24, { vol: 0.35, to: 1900, wob: 90, rate: 38 }), splat: () => { hiss(0, 0.2, { freq: 900, to: 220, q: 0.6, vol: 0.9 }); thud(0, 0.5, 170); },
  bell: () => { for (const [t, f] of [[0, 1046], [0.42, 784]]) { tone(f, t, 1.3, { vol: 0.3 }); tone(f * 2.76, t, 0.6, { vol: 0.12 }); tone(f * 5.4, t, 0.2, { vol: 0.05 }); } }, ding: () => { tone(1568, 0, 0.8, { vol: 0.22 }); tone(3136, 0, 0.3, { vol: 0.08 }); }, sparkle: () => { for (let i = 0; i < 7; i++) tone(1400 + Math.random() * 1900, i * 0.055, 0.28, { vol: 0.09 }); },
  zip: () => hiss(0, 0.5, { freq: 700, to: 3800, q: 4, vol: 0.6 }), buzz: () => tone(205, 0, 1.1, { type: 'sawtooth', vol: 0.12, wob: 26, rate: 9, attack: 0.15 }), fire: () => { hiss(0, 0.9, { freq: 500, to: 900, q: 0.4, vol: 0.9, attack: 0.15 }); thud(0, 0.4, 90); }, drip: () => tone(700, 0, 0.09, { vol: 0.3, to: 1500 }), blow: () => hiss(0, 1.2, { freq: 480, to: 700, q: 0.7, vol: 0.45, attack: 0.3 }),
  slide: () => tone(980, 0, 0.75, { vol: 0.24, to: 240 }), up: () => tone(260, 0, 0.6, { vol: 0.24, to: 1100 }), jig: () => [659, 784, 880, 784, 659, 784, 988, 880].forEach((f, i) => bar(f, i * 0.16, 0.24)), jet: () => { hiss(0, 1.8, { freq: 240, to: 1300, q: 0.5, vol: 0.8, attack: 0.5 }); }, kiss: () => { hiss(0, 0.05, { freq: 3000, q: 3, vol: 0.4 }); tone(900, 0.03, 0.09, { vol: 0.28, to: 1700 }); },
  roar: () => { tone(110, 0, 0.6, { type: 'sawtooth', vol: 0.22, to: 70, wob: 14, rate: 27, attack: 0.08 }); hiss(0, 0.6, { freq: 300, q: 0.5, vol: 0.5, attack: 0.1 }); }, engine: () => tone(62, 0, 1.3, { type: 'sawtooth', vol: 0.16, to: 96, wob: 7, rate: 15, attack: 0.2 }), night: () => [784, 659, 587, 523].forEach((f, i) => bar(f, i * 0.3, 0.2)), morning: () => [523, 659, 784, 1047].forEach((f, i) => bar(f, i * 0.13, 0.24)),
};
export const fx = (name, after = 0) => { if (!ctx || asleep) return; if (after) setTimeout(() => EFFECTS[name](), after * 1000); else EFFECTS[name](); };
export const effects = Object.keys(EFFECTS);
