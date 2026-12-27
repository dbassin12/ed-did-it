"""The 26 letter sounds, cut out of recorded words. The ones that can be held come out of a slow-motion word ("mmm" from mom) and are as long as a teacher makes them.
The ones that can't, like B and T, keep only a breath of the vowel that follows. sounds.py [letters]"""
import json, os, sys
import numpy as np, soundfile as sf
import flat, hold
from clean import SR, level, loud
from wordlist import W
only = sys.argv[1] if len(sys.argv) > 1 else None; os.makedirs('rec', exist_ok=True); D = os.environ.get('SLOW', 'slow')
HELD = dict(a='add dad:1 bad:1 mad:1 sad:1', e='egg Ed bed:1 red:1 fed:1 ten:1', i='in dig:1 big:1 did:1 sit:1 six:1', o='on odd hop:1 dog:1 pop:1 hot:1', u='up tub:1 mud:1 bus:1 duck:1 cup:1', f='fan fox fed fell', h='hop hat hug hot hen', l='leg log lid', m='mom mad mud milk', n='not sun:2 fan:2 win:2',
            r='red run rock ran', s='sun sad sat six bus:2', v='van vet', w='wet win wig', y='yes yum yak', z='zip buzz:2')
SHORT = dict(b='bus big box bad', c='cup cat can cab', d='duck dig dad dog', g='gum got gab', j='jump jam jig jet', k='kid kick kiss', p='pup pop', t='tub ten')
def fade(x, a, b): x = x.copy(); n, m = max(1, int(a*SR)), max(1, int(b*SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m)**1.3; return x
def put(l, x, db, source): sf.write(f'rec/snd-{l}.wav', level(x, db), SR); json.dump(dict(source=source), open(f'rec/snd-{l}.json', 'w')); print(l, f'{len(x)/SR:.2f} s from', source, flush=True)
def slow(w): info = json.load(open(f'{D}/{w}.info')); return sf.read(f'{D}/{w}.wav')[0], json.load(open(f'{D}/{w}.json')), info
for l, places in HELD.items():
    if only and l not in only: continue
    best = None
    for p in places.split():
        w, u = (p.split(':')+[0])[:2]; u = int(u)
        try: x, marks, info = slow(w); m = marks[u]; m['ls']
        except (FileNotFoundError, KeyError): continue
        s = info['said']+.5*info['slow']+.5*info['rest']-(.6 if m['g'] in info['short'] else 0)-max(0, info['stray']-2)*.05+min(.3, (m['go']-m['at'])/SR)*.6
        if best is None or s > best[0]+.05: best = s, w, u, x, m
    if not best: print(l, 'NOTHING TO CUT IT FROM'); continue
    s, w, u, x, m = best; n = int((.36 if l == 'h' else .62)*SR); a = max(0, m['at']-int(.01*SR)) if u == 0 else m['at']+int(.03*SR); y = x[a:m['le']]; y = np.concatenate([y]+[x[m['ls']:m['le']]]*max(0, -(-(n-len(y))//(m['le']-m['ls']))))
    r = loud(y); late = int(np.argmax(r > r.max()*.15))*120; y = np.concatenate([y[max(0, late-int(.01*SR)):]]+[x[m['ls']:m['le']]]*(late//(m['le']-m['ls'])+1))                    # no silence in front
    put(l, fade(y[:n], .012, .12), -21 if l in 'hf' else -17, f'{w} ({s:.2f})')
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
if not only or 'q' in only: x, marks, _ = slow('quack'); m = marks[0]; put('q', fade(x[max(0, m['at']-int(.01*SR)):min(m['ls']+int(.10*SR), m['le'])] if 'ls' in m else x[m['at']:m['at']+int(.3*SR)], .004, .08), -17, 'quack')
