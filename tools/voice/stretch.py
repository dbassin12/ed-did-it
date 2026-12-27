"""Hold sounds the way a teacher does ("fffeeed"), using only real cycles of the recorded voice.
Pitch is pinned to HZ while generating, so every voice cycle is exactly P samples and any hold can loop perfectly."""
import numpy as np
from ctl import run, SR
HZ = 200; P = SR // HZ
flat = lambda f, d: np.where(f > 50, HZ, f)
def natural(ph, dur): 
    a, d, f, e = run(ph, dur=dur, f0=flat); return a.astype(np.float64), np.cumsum(d) * .025
def feats(x):
    """Per 5 ms: loudness (dB), periodicity at the pinned pitch, spectrum shape."""
    H = P; W = 4 * P; n = (len(x) - W) // H; win = np.hanning(W); L, V, M = [], [], []
    for i in range(n):
        s = x[i*H:i*H+W]; L.append(10*np.log10(np.mean(s*s) + 1e-9)); a, b = s[:-P], s[P:]
        V.append(float(np.dot(a, b) / (np.sqrt(np.dot(a, a)*np.dot(b, b)) + 1e-9)))
        S = np.abs(np.fft.rfft(s * win))[:W//2]; bands = np.add.reduceat(S*S, [2,4,6,8,10,12,15,18,22,27,33,40,50,62,78,100,130,170]); M.append(10*np.log10(bands + 1e-7))
    return np.array(L), np.array(V), np.array(M), (np.arange(n)*H + W/2) / SR
def steady(x, t0, t1, need=.07, voiced=None):
    """Steadiest stretch inside t0..t1: the spectrum neither jumps nor drifts, and it is loud enough. Returns cost, start, end."""
    L, V, M, t = feats(x); best = None; ok = (t >= t0) & (t <= t1)
    if not ok.any(): return None
    flux = np.r_[0, np.sqrt(np.mean(np.diff(M, axis=0)**2, axis=1))]; top = L[ok].max(); mid = (t0 + t1) / 2
    for w in (need, need*.75, need*.55):
        k = max(4, int(w*SR/P)); h = max(1, k//3)
        for i in range(len(t) - k):
            if t[i] < t0 or t[i+k-1] > t1: continue
            if voiced is True and V[i:i+k].min() < .8: continue
            drift = np.sqrt(np.mean((M[i:i+h].mean(0) - M[i+k-h:i+k].mean(0))**2))
            s = flux[i+1:i+k].mean()*.6 + drift*.8 + .25*max(0, top - L[i:i+k].mean()) + .3*np.std(L[i:i+k]) + (need - w)*14 + abs((t[i]+t[i+k-1])/2 - mid)*4
            if best is None or s < best[0]: best = (s, t[i], t[i+k-1])
    return best
def cyc_voiced(x, a, b, loop_s, pre=None, post=None, calm=.65):
    """Grains of two cycles, stepping to and fro through a..b. Returns (piece, loop start, loop end) in samples; joins x at a and at b."""
    c0 = int(a*SR); K = max(4, int((b-a)*SR/P)); w = np.hanning(2*P + 1)[:-1]
    G = [x[c0 + j*P - P: c0 + j*P + P].copy() for j in range(K)]
    mean = sum(G)/K; r = np.array([np.sqrt(np.mean(g*g)) for g in G]); m = np.median(r)                  # calm: how far each cycle is drawn toward the average one
    up = list(range(K)); cycle = up + up[-2:0:-1]                      # 0..K-1..1, then again
    reps = max(1, round(loop_s*SR/P/len(cycle))); pre = pre or max(1, round(.2*SR/P/len(cycle))); post = post or pre
    seq = cycle*pre + cycle*reps + cycle*post + up
    y = np.zeros((len(seq)+1)*P)
    for n, j in enumerate(seq):
        k = min(1, n/10, (len(seq)-1-n)/10); g = (G[j]*(1-calm*k) + mean*calm*k) * ((1-k) + k*m/r[j])          # even out loudness inside the hold, not at the joins
        y[n*P:(n+2)*P] += g*w if n < len(seq) else 0
    ls = len(cycle)*pre*P + P; le = ls + len(cycle)*reps*P
    return y, c0 - P, ls, le, c0 + (K-1)*P
def cyc_noise(x, a, b, loop_s, rng=np.random.default_rng(7)):
    g = int(.05*SR)//2*2; h = g//2; w = np.sin(np.pi*(np.arange(g)+.5)/g); lo, hi = int(a*SR), int(b*SR) - g
    if hi - lo < 40: lo -= 200; hi = lo + 400
    N = max(4, round(loop_s*SR/h)); pos = lambda n: rng.integers(lo, hi)
    core = [pos(i) for i in range(N)]; seq = core[-3:] + core + core + core[:3]
    y = np.zeros((len(seq)+1)*h)
    for n, p in enumerate(seq): s = x[p:p+g]; y[n*h:n*h+g] += s*w
    return y, h, 3*h + h, (3+N)*h + h
