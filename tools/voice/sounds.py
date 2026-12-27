"""The 26 letter sounds, cut out of recorded words. The ones that can be held come out of a slow-motion word ("mmm" from mom), just as they were spoken.
The ones that can't, like B and T, keep only a breath of the vowel that follows. sounds.py [letters]"""
import glob, json, os, sys
import numpy as np, soundfile as sf
import flat, hold, vowel
from clean import SR, level, loud
from wordlist import W
from words import sure
only = sys.argv[1] if len(sys.argv) > 1 else None; os.makedirs('rec', exist_ok=True)
HELD = dict(a='add dad:1 bad:1 mad:1 sad:1', e='egg Ed bed:1 red:1 fed:1 ten:1', i='in dig:1 big:1 did:1 sit:1 six:1', o='on odd hop:1 dog:1 pop:1 hot:1', u='up tub:1 mud:1 bus:1 duck:1 cup:1', f='fan fox fed fell', h='hop hat hug hot hen', l='leg log lid', m='mom mad mud milk', n='not sun:2 fan:2 win:2',
            r='red run rock ran', s='sun sad sat six bus:2', v='van vet', w='wet win wig', y='yes yum yak', z='zip buzz:2')
SHORT = dict(b='bus big box bad', c='cup cat can cab', d='duck dig dad dog', g='gum got gab', j='jump jam jig jet', k='kid kick kiss', p='pup pop', t='tub ten')
def fade(x, a, b): x = x.copy(); n, m = max(1, int(a*SR)), max(1, int(b*SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m)**1.3; return x
def put(l, x, db, source): sf.write(f'rec/snd-{l}.wav', level(x, db), SR); json.dump(dict(source=source), open(f'rec/snd-{l}.json', 'w')); print(l, f'{len(x)/SR:.2f} s from', source, flush=True)
Z = json.load(open('align-z.json')); ear = vowel.Ear(file=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vowels.npz')); LONG = .7
def held(l, w, u):
    """Every take of this sound in this slow word, as it was spoken: [(how good, how long, sound, take)]. It has to be long enough by itself, because repeating a piece of it sounds like a robot."""
    ph, idx = W[w]['ph'], [k for k, p in enumerate(W[w]['ph']) if p not in 'ˈː']; i, j = W[w]['units'][u][1:]; k = [n for n, q in enumerate(idx) if i <= q < j][-1]; out = []
    for f in glob.glob(f'cut/z-{w}.*.wav'):
        if f not in Z: continue
        x = hold.begin(sf.read(f)[0]); a, b = Z[f]['cuts'][k:k+2]; a += .04 if u else 0; b -= .05 if k+1 < len(idx) else 0
        if b-a < (.2 if l == 'h' else .32): continue
        b = min(b, a+(.4 if l == 'h' else LONG)); y = x[max(0, int(a*SR)):int(b*SR)]; r = 20*np.log10(loud(y)[4:-4]+1e-6); s = -float(np.std(r))*.06-abs(b-a-.55)
        if l in 'aeiou': s += 1.2*float(ear.chance(x, ph[idx[k]])[int(a*200):int(b*200)].mean())
        if l not in 'fhs': f0 = flat.tune(y, 65, 330)[1]; f0 = f0[f0 > 0]; s -= .5 if len(f0) < 20 else max(0, float(np.std(12*np.log2(f0/np.median(f0))))-.5)*.12
        out.append((s, b-a, y, f))
    return out
for l, places in HELD.items():
    if only and l not in only: continue
    best = None; T = sorted([(*h, w) for p in places.split() for w, u in [(p.split(':')+[0])[:2]] for h in held(l, w, int(u))], key=lambda t: -t[0])
    for s, long, y, f, w in T[:5]:                                                       # and the word it comes from has to be clear
        c = s+.5*sure(w, hold.begin(sf.read(f)[0]), .25)[0]
        if best is None or c > best[0]: best = c, long, y, f
    if not best: print(l, 'NOTHING TO CUT IT FROM'); continue
    c, long, y, f = best; put(l, fade(y, .02, min(.16, long*.35)), -21 if l in 'hf' else -17, f'{f} ({c:.2f}, {len(T)} to choose from)')
A = json.load(open('align-w.json'))
def said(w):
    """The clearest take of a single word, where its sounds start, where its stops burst, and how sure the recognizer was."""
    J = json.load(open(f'takes/{w}.json')); f = f"cut/w-{w}.{J['take']}.wav"; return hold.begin(sf.read(f)[0]), A[f]['cuts'], A[f]['burst'], J['p']
for l, places in SHORT.items():
    if only and l not in only: continue
    best = None
    for w in places.split():
        try: x, cuts, burst, p = said(w)
        except (FileNotFoundError, KeyError): continue
        edge = np.convolve(np.abs(np.diff(x, prepend=0)), np.ones(96)/96, 'same'); a = max(0, int((burst[0]-.03)*SR)); r = edge[a:int((burst[0]+.04)*SR)]; on = a+int(np.where(r > r.max()*.35)[0][0])       # the burst
        t, f = flat.tune(x, 65, 330); size = loud(x); k = [q for q in np.where((f > 0) & (t > on/SR+.004))[0] if size[min(len(size)-1, int(t[q]*200))] > size.max()*.2]; voice = float(t[k[0]]) if k else on/SR+.05                    # and where the voice starts
        s = p-abs(voice-on/SR-(.012 if l in 'bdgj' else .06))*2
        if best is None or s > best[0]+.05: best = s, w, x, on, voice
    if not best: print(l, 'NOTHING TO CUT IT FROM'); continue
    s, w, x, on, voice = best; put(l, fade(x[max(0, on-int((.045 if l in 'bdgj' else .012)*SR)):int(max(voice+.075, on/SR+.10)*SR)], .006, .055), -18, f'{w} ({s:.2f})')
if not only or 'x' in only: x, cuts, _, _ = said('box'); edge = np.convolve(np.abs(np.diff(x, prepend=0)), np.ones(96)/96, 'same'); a, b = int(cuts[2]*SR), int((cuts[3]+.02)*SR); on = a+int(np.where(edge[a:b] > edge[a:b].max()*.35)[0][0]); put('x', fade(x[max(0, on-int(.012*SR)):int((cuts[-1]+.02)*SR)], .01, .05), -19, 'box')
if not only or 'q' in only: info = json.load(open('slow/quack.info')); x = hold.begin(sf.read(f"cut/z-{info['take']}.wav")[0]); a, b = info['cuts'][0], info['cuts'][2]; put('q', fade(x[max(0, int((a-.02)*SR)):int(min(b, a+.45)*SR)], .004, .08), -17, info['take'])
