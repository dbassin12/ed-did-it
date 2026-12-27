"""Takes the recordings apart, one file for each line: cut/<id>.<take>.wav. cut.py me of lines:0 words:0 …"""
import difflib, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
import gemini, hear, says
from clean import SR, loud, norm
gemini.LISTEN = True; me, of = int(sys.argv[1]), int(sys.argv[2]); WHO = os.environ.get('WHO', 'Iapetus'); os.makedirs('cut', exist_ok=True)
def heard(x):
    """The words a recognizer hears, and when each one starts."""
    P = hear.parakeet(); y = np.concatenate([np.zeros(int(.4*SR)), x, np.zeros(int(.5*SR))]); s = P.create_stream(); s.accept_waveform(16000, resample_poly(y, 2, 3).astype(np.float32)); P.decode_stream(s); out = []
    for t, a in zip(s.result.tokens, s.result.timestamps):
        if t.startswith((' ', '▁')) or not out: out.append([t.strip(' ▁'), a-.4])
        else: out[-1][0] += t
    return [(n, a) for w, a in out for n in norm(w)]
def far(a, b): return 0 if a == b else .45 if difflib.SequenceMatcher(None, a, b).ratio() >= .5 else 1
def by_words(x, texts):
    """Lines have pauses inside them too, so they are told apart by their words: the cut is the longest silence between the last word of one and the first of the next."""
    H = heard(x); T = [(i, w) for i, t in enumerate(texts) for w in norm(t)]; n, m = len(T), len(H); D = np.zeros((n+1, m+1)); D[:, 0] = np.arange(n+1); D[0] = np.arange(m+1)*.9
    for i in range(n):
        for j in range(m): D[i+1, j+1] = min(D[i, j]+far(T[i][1], H[j][0]), D[i, j+1]+1, D[i+1, j]+.9)
    i, j = n, m; pair = []
    while i and j:
        if abs(D[i, j]-D[i-1, j-1]-far(T[i-1][1], H[j-1][0])) < 1e-9: pair.append((T[i-1][0], H[j-1][1])); i -= 1; j -= 1
        elif abs(D[i, j]-D[i-1, j]-1) < 1e-9: i -= 1
        else: j -= 1
    r = loud(x); q = r < max(r.max()*10**(-36/20), 3e-4); at = [0]; gaps = []
    for k in range(len(texts)-1):
        a = int(max([s for i, s in pair if i <= k], default=0)*SR/120); b = max(a+1, min(len(q), int((min([s for i, s in pair if i > k], default=len(x)/SR)+.05)*SR/120))); best = (0, a, a); s = a
        while s < b:
            e = s
            while e < b and q[e]: e += 1
            best = max(best, (e-s, s, e)); s = max(e, s+1)
        at.append((best[1]+best[2])//2*120); gaps.append(best[0]*.005)
    at.append(len(x)); return [x[a:b] for a, b in zip(at, at[1:])], min(gaps, default=9), D[n, m]/max(1, n)
for kind, take, i, g in list(says.wanted(sys.argv[3:]))[me::of]:
    if all(os.path.exists(f'cut/{id}.{take}.wav') for id, _, _ in g): continue
    try: x = gemini.record(says.parts(g), WHO, take)
    except FileNotFoundError: print(kind, take, i, 'not recorded'); continue
    pieces, sure = gemini.apart(x, len(g))
    if kind == 'slow' and (pieces is None or sure < 1.12 or max(map(len, pieces)) > 7.5*SR): print(kind, take, i, 'left out: the pauses are not clear', sure, flush=True); continue
    if kind == 'lines' or kind != 'slow' and (pieces is None or sure < 1.6): pieces, gap, off = by_words(x, [t for _, t, _ in g]); print(kind, take, i, f'shortest pause {gap:.2f} s, words off {off:.2f}', '' if gap > .3 and off < .25 else '<<<', flush=True)
    for (id, _, _), p in zip(g, pieces): sf.write(f'cut/{id}.{take}.wav', p, SR)
