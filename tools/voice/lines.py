"""Two recognizers listen to every take of the lines, letter names, picture words and numbers. The clearest goes to rec/. lines.py me of [id,id]"""
import glob, json, os, sys
import numpy as np, soundfile as sf
import hear, judge, says
from clean import SR, clear, gaps, level, loud, norm, trim
me, of = int(sys.argv[1]), int(sys.argv[2]); only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; os.makedirs('rec', exist_ok=True); FAST = 140
def listen(id, kind, text, x):
    """1 is perfect."""
    if kind == 'name': r = judge.words(judge.Ear(x).next()); ok = says.HEARD[id[-1]].split(); A = [hear.hear(q(), x) for q in (hear.parakeet, hear.whisper)]; return .4*sum(r.get(w, 0) for w in ok)+.3*sum(' '.join(norm(a)) in ok+['double you'] for a in A), A+sorted([(round(v, 2), k) for k, v in r.items()], reverse=True)[:3]
    a = hear.hear(hear.parakeet(), x); c = clear(text, a)
    if c < 1: return c*.6, [a]
    b = hear.hear(hear.whisper(), x); return .6+.4*clear(text, b), [a, b]
def endings(text, x):
    """After "Which letter says…" the voice likes to add a letter sound of its own. So such a line may also end at any pause."""
    if not text.endswith('…'): return [x]
    r = loud(x); e = np.flatnonzero(np.diff(np.r_[0, (r > r.max()*.03).astype(int), 0])); return [x]+[trim(x[:(a+min(b, a+30))//2*120]) for a, b in zip(e[1::2], e[2::2]) if b-a > 25 and a > 120]
for id, *text, style, kind in [j for j in says.all_lines() if not only or j[0] in only][me::of]:
    fn = f'rec/{id}.json'; best = json.load(open(fn)) if os.path.exists(fn) else None; T = sorted(glob.glob(f'cut/{id}.*.wav')); new = [f for f in T if f not in (best or {}).get('seen', [])]; keep = None
    for f in new:
        take = int(f.split('.')[-2]); t = text[take % 2]; x = level(gaps(trim(sf.read(f)[0]))); x, (c, h) = max(((y, listen(id, kind, t, y)) for y in endings(t, x)), key=lambda q: q[1][0]); long = len(x)/SR; pace = len(norm(t))/long*60; s = float(c)-(max(0, pace-FAST)/FAST*.3 if kind == 'line' and len(norm(t)) > 3 else 0)
        if best is None or s > best['s']+.001: best = dict(id=id, text=text[0], c=round(float(c), 3), s=round(s, 3), take=take, wpm=round(pace), long=round(long, 2), heard=h); keep = x
    if best is None: print('MISS', id, 'has no recording', flush=True); continue
    if new: best['seen'] = T; json.dump(best, open(fn, 'w'), ensure_ascii=False)
    if keep is not None: sf.write(f'rec/{id}.wav', keep, SR)
    good = best['c'] >= (.85 if kind == 'name' else .93) and (kind != 'line' or best['wpm'] <= 150); print('ok  ' if good else 'MISS', id, best['c'], 'take', best['take'], f"{best['wpm']} a minute" if kind == 'line' else f"{best['long']} s", '' if good else [text[0], best['heard']], flush=True)
