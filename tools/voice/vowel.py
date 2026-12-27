"""Which short vowel is this: the one in bad, bed, bid, box or bug? Learned from the voice's own words, so it knows this voice only."""
import numpy as np
from scipy.fft import dct
from stretch import SR
V = 'æɛɪɑʌ'; H = 120
def _bank(n=26, N=1024, lo=150, hi=5500):
    m = lambda f: 2595*np.log10(1+f/700); h = lambda q: 700*(10**(q/2595)-1); p = h(np.linspace(m(lo), m(hi), n+2)); f = np.fft.rfftfreq(N, 1/SR); return np.array([np.maximum(0, np.minimum((f-p[i])/(p[i+1]-p[i]), (p[i+2]-f)/(p[i+2]-p[i+1]))) for i in range(n)])
B = _bank()
def shape(x):
    """One row for every 5 ms: the shape of the sound, without how loud it is."""
    W = 720; x = np.pad(np.asarray(x, float), W//2); n = max(1, (len(x)-W)//H+1); F = np.stack([x[i*H:i*H+W] for i in range(n)])*np.hanning(W); return dct(np.log(np.abs(np.fft.rfft(F, 1024, axis=1))**2@B.T+1e-8), type=2, norm='ortho', axis=1)[:, 1:14]
class Ear:
    def __init__(s, words=None, file=None):
        """words: [(vowel, sound, start, end)], in seconds. Only the middle of each vowel counts. Or a file that save() made."""
        if file: z = np.load(file); s.mean, s.inv = z['mean'], z['inv']; return
        X = {v: [] for v in V}
        for v, x, a, b in words: F = shape(x); i, j = int((a+(b-a)*.25)*SR/H), int((a+(b-a)*.7)*SR/H); X[v].append(F[i:max(j, i+1)])
        s.mean = np.array([np.mean([f.mean(0) for f in X[v]], 0) for v in V]); D = np.concatenate([f-s.mean[k] for k, v in enumerate(V) for f in X[v]]); C = D.T@D/len(D); s.inv = np.linalg.inv(C+np.eye(len(C))*np.trace(C)/len(C)*.1)
    def save(s, file): np.savez(file, mean=s.mean.astype(np.float32), inv=s.inv.astype(np.float32))
    def chance(s, x, v):
        """For every 5 ms: how likely it is this vowel and not one of the others."""
        F = shape(x); d = np.array([[-.5*(f-m)@s.inv@(f-m) for m in s.mean] for f in F])*.35; q = np.exp(d-d.max(1, keepdims=True)); return (q/q.sum(1, keepdims=True))[:, V.index(v)]
