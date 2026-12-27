"""Finds where every sound of a word starts. It knows what each sound of this voice is like (sounds-z.npz for the slow words, sounds-w.npz for the single ones), lines every recording up with that,
learns from all of them together what the sounds are really like, and looks again, until nothing moves. With only a few recordings it learns nothing new.
align.py kind… (z: the slow words, w: the single words) writes align-<kind>.json."""
import glob, json, os, sys
import numpy as np, soundfile as sf
from clean import SR, loud
from vowel import shape
from wordlist import W
H = 120; VOICED = set('bdɡʤ'); STOPS = VOICED | set('ptk')
def rows(x):
    """One row for every 5 ms: the shape of the sound, how loud it is, and whether it is getting louder."""
    F = shape(x); r = loud(np.pad(x, (0, 2*H)))[:len(F)]; r = np.pad(r, (0, len(F)-len(r))); E = np.clip(20*np.log10(r/r.max()+1e-9), -50, 0); d = np.zeros(len(E)); d[4:-4] = E[8:]-E[:-8]; k = np.clip((E+45)/15, 0, 1)[:, None]; return np.hstack([F*k, E[:, None]*.6, d[:, None]*.35])
def states(ph):
    """The steps a word goes through: (name, least rows, may be skipped, which sound). A stop is a silence and then a burst; the others have a beginning, a middle and an end."""
    out = [('sil', 1, True, -1)]
    for i, p in enumerate(ph):
        if p in STOPS: out += [('hum' if p in VOICED else 'gap', 2, i == 0, i), (p, 3, False, i)]
        else: out += [(p+'1', 2, False, i), (p+'2', 4, False, i), (p+'3', 2, False, i)]
    return out+[('sil', 1, True, len(ph))]
def path(F, st, model):
    """The best way through the steps. Returns the step of every row, and how badly it fits."""
    mean, inv = model; n = len(F); C = np.empty((len(st), n))
    for s, (name, *_ ) in enumerate(st): d = F-mean[name]; C[s] = .5*np.einsum('ij,jk,ik->i', d, inv, d)
    X = [(s, k) for s, (_, least, *_ ) in enumerate(st) for k in range(least)]; first = {}; last = {}
    for i, (s, k) in enumerate(X): first.setdefault(s, i); last[s] = i
    came = []                                                                  # which places each place can be reached from
    for i, (s, k) in enumerate(X):
        q = [i] if i == last[s] else []
        if k: q.append(i-1)
        else:
            b = s-1
            while b >= 0:
                q.append(last[b])
                if not st[b][2]: break
                b -= 1
        came.append(q)
    D = np.full(len(X), np.inf); T = np.zeros((n, len(X)), np.int16)
    for i, (s, k) in enumerate(X):
        if k == 0 and all(st[b][2] for b in range(s)): D[i] = C[s, 0]
    for t in range(1, n):
        N = np.full(len(X), np.inf)
        for i, q in enumerate(came):
            if q: j = min(q, key=lambda j: D[j]); N[i] = D[j]+C[X[i][0], t]; T[t, i] = j
        D = N
    ends = [last[s] for s in range(len(st)) if all(st[b][2] for b in range(s+1, len(st)))]; i = min(ends, key=lambda j: D[j]); cost = D[i]/n; out = np.empty(n, int)
    for t in range(n-1, -1, -1): out[t] = X[i][0]; i = T[t, i]
    return out, cost
def learn(items, rounds=12):
    """items: {name: (rows, sounds, the step of every row, as a first guess)}"""
    at = {f: a for f, (_, _, a) in items.items()}
    for r in range(rounds):
        B = {}
        for f, (F, ph, _) in items.items():
            st = states(ph)
            for s in range(len(st)): k = at[f] == s; B.setdefault(st[s][0], []).append(F[k]) if k.any() else None
        B = {n: np.concatenate(b) for n, b in B.items()}; mean = {n: np.median(b, 0) if len(b) > 20 else b.mean(0) for n, b in B.items()}; R = np.concatenate([b-mean[n] for n, b in B.items()]); lim = np.percentile(np.abs(R), 97, axis=0); R = np.clip(R, -lim, lim); C = R.T@R/len(R); model = mean, np.linalg.inv(C+np.eye(len(C))*np.trace(C)/len(C)*.03); moved = 0; cost = {}
        for f, (F, ph, _) in items.items(): a, cost[f] = path(F, states(ph), model); moved += np.mean(a != at[f]); at[f] = a
        print('round', r+1, f'{moved/len(items):.3f} moved, fit {np.mean(list(cost.values())):.2f}', flush=True)
        if moved/len(items) < .003: break
    return model, at, cost
def starts(a, ph):
    """Where each sound starts and the last one ends (seconds); and for a stop, where the silence or the hum before it is over."""
    st = states(ph); own = np.array([q[3] for q in st])[a]; first = lambda n, i: next((float(np.argmax(a == s)*H/SR) for s, q in enumerate(st) if q[0] == n and q[3] == i and (a == s).any()), None)
    return dict(cuts=[float(np.argmax(own == i)*H/SR) for i in range(len(ph))]+[float((np.where(own == len(ph)-1)[0][-1]+1)*H/SR)], burst=[first(p, i) if p in STOPS else None for i, p in enumerate(ph)])
if __name__ == '__main__':
    import hold
    for kind in sys.argv[1:]:
        items = {}; cost = {}; file = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'sounds-{kind}.npz'); z = np.load(file); model = dict(zip(z['names'].tolist(), z['mean'])), z['inv']
        for f in sorted(glob.glob(f'cut/{kind}-*.wav')):
            w = f.split(f'/{kind}-')[1].split('.')[0]; x, _ = sf.read(f)
            if w not in W or not .25*SR < len(x) < 9*SR: continue
            F = rows(hold.begin(x)); ph = [p for p in W[w]['ph'] if p not in 'ˈː']; a, cost[f] = path(F, states(ph), model); items[f] = F, ph, a
        print(len(items), 'recordings', flush=True); at = {f: a for f, (_, _, a) in items.items()}
        if len(items) >= 60: (mean, inv), at, cost = learn(items); np.savez(file, names=np.array(list(mean)), mean=np.array(list(mean.values()), np.float32), inv=inv.astype(np.float32))
        json.dump({f: starts(at[f], items[f][1]) | dict(off=round(float(cost[f]), 2)) for f in items}, open(f'align-{kind}.json', 'w'))
