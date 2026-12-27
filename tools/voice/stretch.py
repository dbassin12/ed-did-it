"""Finds steady places in a word whose pitch was ironed flat (flat.py), and makes short sounds longer out of their own cycles.
use(P) sets how many samples one cycle of the voice has."""
import numpy as np
SR = 24000; P = 160
STOP = set('bdɡptkʤʧ'); HISS = set('fshʃθ'); VOWELS = set('æɛɪɑʌ')
def use(p):
    global P; P = int(p)
def feats(x):
    """For every cycle: loudness (dB), how regular the voice is, the shape of the sound, and the time (s)."""
    W = 4*P; n = (len(x)-W)//P; win = np.hanning(W); L, V, M = [], [], []
    for i in range(n):
        s = x[i*P:i*P+W]; a, b = s[:-P], s[P:]; L.append(10*np.log10(np.mean(s*s)+1e-9)); V.append(float(np.dot(a, b)/(np.sqrt(np.dot(a, a)*np.dot(b, b))+1e-9)))
        S = np.abs(np.fft.rfft(s*win))[:W//2]; M.append(10*np.log10(np.add.reduceat(S*S, [2, 4, 6, 8, 10, 12, 15, 18, 22, 27, 33, 40, 50, 62, 78, 100, 130, 170])+1e-7))
    return np.array(L), np.array(V), np.array(M), (np.arange(n)*P+W/2)/SR
def ringing(x, t0, t1, drop=12):
    """The part of a voiced sound where the voice really rings: not the silence before a T, and not the creak in front of it."""
    L, V, M, t = feats(x); k = np.where((t >= t0) & (t <= t1))[0]
    if len(k) < 6: return t0, t1
    ok = (V[k] > .8) & (L[k] > np.max(np.where(V[k] > .8, L[k], -99))-drop); best = (0, 0, 0); i = 0
    while i < len(k):
        j = i
        if ok[i]:
            while j+1 < len(k) and (ok[j+1] or (j+2 < len(k) and ok[j+2])): j += 1
            best = max(best, (j-i, i, j))
        i = j+1
    return (float(t[k[best[1]]]), float(t[k[best[2]]])) if best[0] >= 6 else (t0, t1)
def steady(x, t0, t1, need=.07, voiced=False):
    """The steadiest stretch between t0 and t1: (cost, start, end)."""
    L, V, M, t = feats(x); ok = (t >= t0) & (t <= t1); best = None
    if not ok.any(): return None
    jump = np.r_[0, np.sqrt(np.mean(np.diff(M, axis=0)**2, axis=1))]; top = L[ok].max(); mid = (t0+t1)/2
    for w in (need, need*.75, need*.55):
        k = max(4, int(w*SR/P)); h = max(1, k//3)
        for i in range(len(t)-k):
            if t[i] < t0 or t[i+k-1] > t1 or voiced and V[i:i+k].min() < .8: continue
            drift = np.sqrt(np.mean((M[i:i+h].mean(0)-M[i+k-h:i+k].mean(0))**2)); c = jump[i+1:i+k].mean()*.6+drift*.8+.25*max(0, top-L[i:i+k].mean())+.3*np.std(L[i:i+k])+(need-w)*14+abs((t[i]+t[i+k-1])/2-mid)*4
            if best is None or c < best[0]: best = (c, t[i], t[i+k-1])
    return best
def more_voice(x, a, b, loop, calm=.6):
    """Goes to and fro through the cycles between a and b. Returns the sound, the sample of x where it starts, its loop, and the sample of x where it ends. calm: how far every cycle is drawn toward the average one."""
    c = int(a*SR); K = max(4, int((b-a)*SR/P)); w = np.hanning(2*P+1)[:-1]; G = [x[c+j*P-P:c+j*P+P].copy() for j in range(K)]; mean = sum(G)/K; r = np.array([np.sqrt(np.mean(g*g))+1e-9 for g in G]); m = np.median(r)
    up = list(range(K)); there = up+up[-2:0:-1]; L = len(there); n = max(1, round(loop*SR/P/L)); T = next(m*L+K for m in range(1, 99) if m*L+K >= n*L+27); seq = (there*(T//L+1))[:T]; y = np.zeros((T+1)*P)                          # 10 cycles, the loop, and at least 16 more
    for i, j in enumerate(seq): k = min(1, i/10, (T-1-i)/10); y[i*P:(i+2)*P] += (G[j]*(1-calm*k)+mean*calm*k)*((1-k)+k*m/r[j])*w
    return y, c-P, 11*P, (11+n*L)*P, c+(K-1)*P
def more_noise(x, a, b, loop):
    """The same for F, H and S, which have no cycles: short pieces in a random order."""
    rng = np.random.default_rng(7); g = int(.05*SR)//2*2; h = g//2; w = np.sin(np.pi*(np.arange(g)+.5)/g); lo, hi = int(a*SR), int(b*SR)-g
    if hi-lo < 40: lo = max(0, lo-200); hi = lo+400
    core = [int(rng.integers(lo, hi)) for _ in range(max(4, round(loop*SR/h)))]; seq = core[-3:]+core+core[:5]; y = np.zeros((len(seq)+1)*h)
    for i, p in enumerate(seq): s = x[p:p+g]; y[i*h:i*h+len(s)] += s*w[:len(s)]
    return y, h, 4*h, (4+len(core))*h
