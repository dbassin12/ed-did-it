"""Turns every take of a slow-motion word into slow/<word>.wav with its marks, and keeps the best. slow.py me of [word,word]"""
import glob, json, os, sys
import numpy as np, soundfile as sf
import flat, hold, stretch, vowel
from clean import SR, level
from stretch import VOWELS
from wordlist import W
from words import free, sure
me, of = int(sys.argv[1]), int(sys.argv[2]); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; OUT = os.environ.get('SLOW', 'slow'); os.makedirs(OUT, exist_ok=True)
def sounds(w): ph = W[w]['ph']; return ph, [k for k, p in enumerate(ph) if p not in 'ˈː']
def where(kind): return json.load(open(f'align-{kind}.json')) if os.path.exists(f'align-{kind}.json') else {}                   # made by align.py
def teach():
    """What this voice's short vowels sound like, from the single words the recognizer was sure of."""
    L = []; A = where('w')
    for w in W:
        try: J = json.load(open(f'takes/{w}.json')); x, _ = sf.read(f'takes/{w}.wav')
        except FileNotFoundError: continue
        if J['p'] < .6: continue
        ph, idx = sounds(w); f = f"cut/w-{w}.{J['take']}.wav"
        if f not in A: continue
        x = hold.begin(sf.read(f)[0]); cuts = A[f]['cuts']; k = next(i for i, q in enumerate(idx) if ph[q] in VOWELS); L.append((ph[idx[k]], x, cuts[k], cuts[k+1]))
    file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vowels.npz')
    if len(L) < 40 or len({v for v, *_ in L}) < 5: return vowel.Ear(file=file) if os.path.exists(file) else None                                  # too few words: use what it learned the last time
    V = vowel.Ear(L)
    if me == 0: V.save(file)
    return V
RHYMES = {'Ed': ['fed', 'bed', 'red']}                                                  # "Ed" by itself drifts to "add", so it may also be the end of a word that rhymes
PITCH = {}
def name(f): return os.path.basename(f)[2:-4]+('n' if '/w-' in f else '')
def load(f, w, src):
    """One take, ironed flat, and where its sounds start: (as spoken, flat, cuts, how far the pitch strays), or None when it can't be used."""
    x, _ = sf.read(f)
    if not .3*SR < len(x) < 9*SR: return None
    x = hold.begin(x); hz, stray = hold.note(x); P = PITCH[name(f)] = round(SR/min(230, max(95, hz or 120))); stretch.use(P); y = flat.flatten(x, stretch.P, 65, 330); cuts = A[f]['cuts']
    if src != w:
        a = cuts[1]; n = int(.03*SR); x, y = x[int(a*SR):].copy(), y[int(a*SR):].copy(); cuts = [c-a for c in cuts[1:]]
        for s in (x, y): s[:n] *= np.linspace(0, 1, n)
    return x, y, cuts, stray
def hear(w, x):
    """How well the word comes across, from 0 to 1: a forced choice between words that sound alike, and what another recognizer writes down by itself."""
    c, h = sure(w, x, .25); return .65*c+.35*free(w, x), h
if __name__ == '__main__':
    A = {**where('w'), **where('z')}; V = teach(); print('knows the vowels' if V else 'does not know the vowels', flush=True)
    for w in [w for w in W if not only or w in only][me::of]:
        info = f'{OUT}/{w}.info'; best = json.load(open(info)) if os.path.exists(info) else None; ph, idx = sounds(w); u, v = next((n, ph[idx[k]]) for n, (g, i, j) in enumerate(W[w]['units']) for k in range(len(idx)) if i <= idx[k] < j and ph[idx[k]] in VOWELS); keep = None; tried = []; todo = []; seen = []
        for src in [w]+RHYMES.get(w, []):
            for f in sorted(glob.glob(f'cut/z-{src}.*.wav'))+(sorted(glob.glob(f'cut/w-{w}.*.wav')) if src == w and best and best['s'] < .72 else []):         # still not good: try the word as it is said at a normal speed, with only its loops held
                seen.append(f)
                if f in (best or {}).get('seen', []) or f not in A: continue
                got = load(f, w, src)
                if got: x, y, cuts, stray = got; said, _ = hear(w, x); fit = V and V.chance(y, v); k = next(k for k, q in enumerate(idx) if ph[q] == v); true = max(np.convolve(fit[int(cuts[k]*200):int(cuts[k+1]*200)+20], np.ones(20)/20, 'valid')) if V else .5; todo.append((said+true-max(0, stray-2)*.05, name(f), y, cuts, stray, said, fit))
        for _, take, y, cuts, stray, said, fit in sorted(todo, key=lambda t: -t[0])[:4]:                # the most promising takes
            if best and best['s'] > .87: break
            stretch.use(PITCH[take]); done = []
            for place in (None, .3, .6) if V else (.3, .6):
                try: z, marks, short = hold.build(y, ph, idx, cuts, W[w]['units'], place, fit if place is None else None)
                except (ValueError, IndexError) as e: tried.append((take, place, repr(e)[:80])); break
                if marks in done: continue
                done.append(marks); (a, ha), (b, hb) = hear(w, z), hear(w, hold.slid(z, marks)); m = marks[u]; true = float(np.mean(V.chance(z, v)[m['ls']//120:m['le']//120])) if V and 'ls' in m else .5       # true: is the held vowel the right one?
                s = .15*said+.3*a+.2*b+.35*true-max(0, stray-2)*.02-.02*len(short); tried.append((take, place, round(said, 2), round(a, 2), round(b, 2), round(true, 2), round(stray, 1), ''.join(short), ha if a < .7 else '', hb if b < .5 else ''))
                if best is None or s > best['s']+.004: best = dict(s=round(s, 3), take=take, place=place, said=round(said, 2), slow=round(a, 2), rest=round(b, 2), true=round(true, 2), stray=round(stray, 1), P=stretch.P, short=short, cuts=cuts); keep = z, marks
                if a > .8 and b > .6 and true > .7: break
        if best is None: print(json.dumps([w, 0, 0, 0, 0, 0, 0, 0, tried]), flush=True); continue
        best['seen'] = seen; json.dump(best, open(info, 'w'), ensure_ascii=False)
        if keep: sf.write(f'{OUT}/{w}.wav', level(keep[0]), SR); json.dump(keep[1], open(f'{OUT}/{w}.json', 'w'), ensure_ascii=False)
        print(json.dumps([w, best['take'], best['said'], best['slow'], best['rest'], best['true'], best['stray'], round(sf.info(f'{OUT}/{w}.wav').duration, 2), tried]), flush=True)
