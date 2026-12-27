"""Picks the best take of every slow-motion word, and marks where each letter's sound starts. The recording itself is left as it was spoken: nothing is stretched, looped or tuned,
because all of that sounds like a robot. slow.py me of [word,word] writes slow/<word>.wav, .json (the marks) and .info."""
import glob, json, os, sys
import numpy as np, soundfile as sf
import hear, hold, vowel
from clean import SR, level
from hold import STOP, VOWELS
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
def rate(x, w, cuts, V):
    """How promising a take is, before anybody listens: the right vowel, an easy pace, a calm pitch, and no sound that is over too soon or goes on and on."""
    ph, idx = sounds(w); P = [ph[q] for q in idx]; long = cuts[-1]-cuts[0]; hz, stray = hold.note(x); k = next(k for k, p in enumerate(P) if p in VOWELS); true = float(V.chance(x, P[k])[int(cuts[k]*200):int(cuts[k+1]*200)+1].mean()) if V else .5
    each = [b-a for p, a, b in zip(P, cuts, cuts[1:]) if p not in STOP]; best = .45+.33*len(each)
    return true-abs(np.log(long/best))*.5-max(0, stray-2.5)*.04-sum(max(0, .14-d)*3+max(0, d-.8)*.8 for d in each), true, stray, each
def marks(w, cuts, n):
    """at: the letter's sound starts. go: a sound that can be held is over, and the next one begins."""
    ph, idx = sounds(w); out = []
    for u, (g, i, j) in enumerate(W[w]['units']):
        own = [k for k, q in enumerate(idx) if i <= q < j]; m = dict(g=g, at=0 if u == 0 else int(cuts[own[0]]*SR))
        if ph[idx[own[-1]]] not in STOP: m['go'] = n if u == len(W[w]['units'])-1 else int((cuts[own[-1]+1]-.015)*SR)
        out.append(m)
    return out
if __name__ == '__main__':
    A = where('z'); V = teach(); print('knows the vowels' if V else 'does not know the vowels', flush=True)
    for w in [w for w in W if not only or w in only][me::of]:
        T = []
        for f in sorted(glob.glob(f'cut/z-{w}.*.wav')):
            x, _ = sf.read(f)
            if f not in A or not .4*SR < len(x) < 5*SR: continue
            x = hold.begin(x); T.append((*rate(x, w, A[f]['cuts'], V), f, x))
        best = None
        for r, true, stray, each, f, x in sorted(T, key=lambda t: -t[0])[:6]:                       # the most promising takes are listened to
            c, heard = sure(w, x, .25); said = .5*c+.5*free(w, x, hear.parakeet, hear.whisper); s = said+.7*r
            if best is None or s > best['s']: best = dict(s=round(s, 3), take=os.path.basename(f)[2:-4], said=round(said, 2), true=round(true, 2), stray=round(stray, 1), each=[round(d, 2) for d in each], heard=heard, cuts=A[f]['cuts']); keep = x
        if best is None: print(json.dumps([w, 0]), flush=True); continue
        x = keep; end = min(len(x), int((best['cuts'][-1]+.12)*SR)); x = level(x[:end]); sf.write(f'{OUT}/{w}.wav', x, SR); json.dump(marks(w, best['cuts'], len(x)), open(f'{OUT}/{w}.json', 'w'), ensure_ascii=False); json.dump(best, open(f'{OUT}/{w}.info', 'w'), ensure_ascii=False)
        print(json.dumps([w, best['take'], best['said'], best['true'], best['stray'], best['each'], round(len(x)/SR, 2), best['heard'] if best['said'] < .8 else '']), flush=True)
