"""Which sounds can be held, and small measurements of a spoken word."""
import numpy as np
import flat
from clean import SR, loud
STOP = set('bdɡptkʤʧ'); VOWELS = set('æɛɪɑʌ')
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
