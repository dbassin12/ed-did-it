"""Picks the clearest take of every single word: takes/<word>.wav. words.py me of [word,word]"""
import glob, json, os, sys
import numpy as np, soundfile as sf
import hear, judge
from clean import SR, norm, trim
from rivals import RIVAL, SAME
from wordlist import W
def sure(word, x, full):
    """How sure a recognizer is that it hears this word and not one that sounds like it. full: how much of its attention counts as plenty."""
    r, total = judge.Ear(x).choose(RIVAL[word].split()); c = sum(r.get(w, 0) for w in SAME.get(word, [word.lower()])); return c*(.5+.5*min(1, total/full)), {k: round(v, 2) for k, v in r.items() if v > .03}
def free(word, x, *ears):
    """How many of these recognizers write down exactly this word, when they may write anything (0 to 1)."""
    return float(np.mean([' '.join(norm(hear.hear(r(), x))) in [' '.join(norm(s)) for s in SAME.get(word, [word])] for r in ears or [hear.parakeet]]))
if __name__ == '__main__':
    me, of = int(sys.argv[1]), int(sys.argv[2]); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; os.makedirs('takes', exist_ok=True)
    for w in [w for w in W if not only or w in only][me::of]:
        fn = f'takes/{w}.json'; best = json.load(open(fn)) if os.path.exists(fn) else None; F = sorted(glob.glob(f'cut/w-{w}.*.wav')); keep = None
        for f in F:
            if f in (best or {}).get('seen', []): continue
            x = trim(sf.read(f)[0]); c, heard = sure(w, x, .6); c = .5*c+.5*free(w, x, hear.parakeet, hear.whisper)
            if best is None or c > best['p']+.004: best = dict(p=round(c, 3), take=int(f.split('.')[-2]), heard=heard); keep = x
        if best is None: print('MISS', w, 'has no recording', flush=True); continue
        best['seen'] = F; json.dump(best, open(fn, 'w'))
        if keep is not None: sf.write(f'takes/{w}.wav', keep, SR)
        print('ok  ' if best['p'] > .6 else 'MISS', w, best['p'], 'take', best['take'], '' if best['p'] > .8 else best['heard'], flush=True)
