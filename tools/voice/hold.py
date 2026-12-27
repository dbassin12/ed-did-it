"""A word that was really spoken in slow motion gets a loop inside every sound that can be held, so the game can stay on a letter as long as a finger does.
When nobody holds it, the word sounds the way it was spoken."""
import numpy as np
import flat, stretch
from clean import loud, silences
from stretch import HISS, SR, STOP, VOWELS, feats, more_noise, more_voice, ringing, steady
LONGEST = dict(vowel=.6, other=.6)                                           # a hold that goes on and on is cut shorter (seconds)
def begin(x, drop=34, least=.05):
    """Cuts off breath, clicks and hiss: the word starts with the first sound that lasts."""
    r = loud(x); on = r > r.max()*10**(-drop/20); n = int(least*SR/120); run = a = 0
    for i, o in enumerate(on):
        run = run+1 if o or (run and i+1 < len(on) and on[i+1]) else 0
        if run >= n: a = i-run+1; break
    a = max(0, a*120-int(.05*SR)); b = min(len(x), (np.where(on)[0][-1]+1)*120+int(.12*SR)); y = np.asarray(x[a:b], float).copy(); m = int(.03*SR); y[:m] *= np.linspace(0, 1, m); y[-m*2:] *= np.linspace(1, 0, m*2); return y
def note(x, lo=65, hi=330):
    """The middle pitch of the word, and how far it strays from it, in semitones."""
    f = flat.tune(x, lo, hi)[1]; f = f[f > 0]
    if len(f) < 8: return 0, 9.
    m = float(np.median(f)); return m, float(np.std(12*np.log2(f/m)))
def window(x, t0, t1, voiced, where=.3, fit=None):
    """The best stretch to loop: long, steady, with an end that is like its start, and with the right vowel in it (fit)."""
    P = stretch.P; L, V, M, t = feats(x); best = None; k = (t >= t0) & (t <= t1); top = L[k].max() if k.any() else 0
    for w in (.34, .28, .22, .17, .13, .10):
        n = max(8, round(w*SR/P)); q = n*P/SR; X = min(.06, q*.4)
        for a in np.arange(t0+X, t1-q+1e-6, .01):
            i, j = np.searchsorted(t, [a, a+q]); j = min(j, len(t)-3); i = max(2, i)
            if j-i < 6 or voiced and np.mean(V[i:j] > .75) < .9: continue
            A, B = M[i-2:i+3].mean(0), M[j-2:j+3].mean(0); c = np.sqrt(np.mean((A-B)**2))+.5*np.sqrt(np.mean((M[i:j]-M[i:j].mean(0))**2))+.5*abs(L[j-2:j+3].mean()-L[i-2:i+3].mean())+.2*max(0, top-L[i:j].mean())+(.34-w)*9
            c += abs(a+q/2-t0-X-where*(t1-t0-X))*3 if fit is None else (1-np.mean(fit[int(a*200):int((a+q)*200)+1]))*9
            if best is None or c < best[0]: best = (c, a, n, X)
    return best and best[1:]
def fade(X, voiced):
    """Two sounds with the same cycles add up evenly, two hisses don't."""
    k = np.arange(X)/X; return (k, 1-k) if voiced else (np.sin(k*np.pi/2), np.cos(k*np.pi/2))
def seam(y, a, n, X, voiced):
    """Makes y[a:a+n] loop without a seam, and still flow on into what comes after."""
    up, dn = fade(X, voiced); b = a+n; size = lambda s: np.sqrt(np.mean(s**2))+1e-9; r = np.clip(size(y[a-X:a+X])/size(y[b-X:b+X]), .5, 2); gain = np.ones(len(y)); gain[a:b] = r**np.linspace(0, 1, n); gain[b:b+X] = r**(1-np.arange(X)/X)[:len(gain[b:b+X])]; x = y*gain
    y = x.copy(); y[b-X:b] = x[b-X:b]*dn+x[a-X:a]*up; m = min(X, len(x)-b); y[b:b+m] = x[a:a+m]*dn[:m]+x[b:b+m]*up[:m]; return y
def build(x, ph, idx, cuts, units, where=.3, fit=None):
    """x: the word, ironed flat at stretch.P samples a cycle. ph: its sounds; idx: which of them count; cuts: where each starts (s); units: which sounds each letter makes.
    Returns the word, a mark for every letter, and the letters whose sound was too short to loop as it is. In a mark, at: the sound starts, ls to le: the loop, go: the end of the hold."""
    P = stretch.P; y = np.asarray(x, float).copy(); marks = []; short = []; edits = []; rest = len(y)-int(.10*SR); r = loud(y); start = max(0, int(np.argmax(r > r.max()*.02))-2)*120
    for u, (g, i, j) in enumerate(units):
        own = [k for k, q in enumerate(idx) if i <= q < j]; k = own[-1]; p = ph[idx[k]]; at = int(cuts[own[0]]*SR); t0, t1 = cuts[k], cuts[k+1]; last = u == len(units)-1; voiced = p not in HISS; vowel = p in VOWELS
        if u == 0: at = min(at, start)                                        # the hum in front of a B belongs to it
        if p in STOP: marks.append(dict(g=g, at=at)); continue
        if voiced: r0, r1 = ringing(y, t0, t1)
        else: L, _, _, t = feats(y); q = np.where((t >= t0) & (t <= t1))[0]; q = q[L[q] > L[q].max()-10] if len(q) else q; r0, r1 = (float(t[q[0]]), float(t[q[-1]])) if len(q) > 4 else (t0, t1)
        m = min(.05, (r1-r0)*.14); w = window(y, r0+m, r1-m, voiced, where if vowel else .3, fit if vowel else None)
        if w:
            a, n, X = w; a = int(a*SR); X = int(X*SR); n *= P; y = seam(y, a, n, X, voiced); b = a+n; end = int(((r1 if last else t1)-.06)*SR); go = max(b+X//2, min(end, rest)) if last else max(b, end); marks.append(dict(g=g, at=at, ls=a, le=b, go=go))
            extra = go-at-int(LONGEST['vowel' if vowel else 'other']*SR); up, dn = fade(X, voiced)
            for p0, p1 in ((b+X+240, go-X-240), (at+int(.08*SR), a-2*X-240)):                                      # a hold that goes on and on is cut shorter, behind its loop and then in front of it
                cut = min(extra, p1-p0)//P*P
                if cut > .05*SR: edits.append((p0, p0+cut+X, y[p0:p0+X]*dn+y[p0+cut:p0+cut+X]*up)); extra -= cut
            continue
        short.append(g); m = min(.012, (r1-r0)*.12); a, b = r0+m, r1-m; s = steady(y, a, b, min(.065, max(.03, (b-a)*.8)), voiced) or steady(y, a, b, min(.065, max(.03, (b-a)*.8))) or (0, a, b)
        if voiced:
            z, st, ls, le, en = more_voice(y, s[1], max(s[2], s[1]+4*P/SR), .24, .15 if p in 'zvʤ' else .6); half = np.hanning(2*P+1)[:-1]
            if st < 0 or en+P > len(y): marks.append(dict(g=g, at=at)); continue
            z[:P] += y[st:st+P]*half[P:]; z[-P:] += y[en:en+P]*half[:P]; edits.append((st, en+P, z)); marks.append(dict(g=g, at=at, into=st, ls=ls, le=le, go=len(z)-P))
        else:
            z, h, ls, le = more_noise(y, max(s[1]-.02, r0), min(s[2]+.02, r1), .22); w = np.sqrt(np.linspace(0, 1, h)); q = max(h+10, min(int((s[1]+s[2])/2*SR), len(y)-h-10)); z[:h] += y[q-h:q]*w[::-1]; z[-h:] += y[q:q+h]*w; edits.append((q-h, q+h, z)); marks.append(dict(g=g, at=at, into=q-h, ls=ls, le=le, go=len(z)-h))
    edits += [(i*120+1200, j*120-1800, y[:0]) for n, i, j in silences(y) if n > 32]                                                                  # the silence in a T or a K lasts at most .16 s
    out = []; pos = 0; moved = []
    for p0, p1, z in sorted(edits, key=lambda e: e[0]):
        if p0 >= pos: out += [y[pos:p0], z]; pos = p1; moved.append((p0, p1, len(z)-(p1-p0)))
    out.append(y[pos:]); to = lambda s: int(next((p0 for p0, p1, d in moved if p0 < s < p1-1 and d == p0-p1), s)+sum(d for p0, p1, d in moved if p1 <= s+1))
    for m in marks: s = to(m.pop('into')) if 'into' in m else None; m.update({q: to(m[q]) if s is None or q == 'at' else s+m[q] for q in ('at', 'ls', 'le', 'go') if q in m})
    return np.concatenate(out), marks, short
def slid(y, marks, hold=.55):
    """The word as it sounds when a finger rests on every letter for a while, played the way the game does it."""
    out = np.zeros(0); f = int(.02*SR); pos = 0; k = np.linspace(0, 1, f)
    def join(o, s): return np.concatenate([o, s]) if len(o) < f or len(s) < f else np.concatenate([o[:-f], o[-f:]*(1-k)+s[:f]*k, s[f:]])
    for i, m in enumerate(marks):
        if 'ls' in m: n = m['ls']-pos+int(hold*SR); s = y[pos:m['le']]; s = np.concatenate([s]+[y[m['ls']:m['le']]]*max(0, -(-(n-len(s))//(m['le']-m['ls'])))); out = join(out, s[:n]); pos = m['go']
        elif i < len(marks)-1: pos = m['at']
    return join(out, y[pos:])
