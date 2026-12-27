"""Irons the pitch of a word flat, so that every cycle of the voice is exactly P samples long and a held sound can loop without a click."""
import numpy as np, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly
SR=24000
def pitch(x,lo=110,hi=480):
    s=parselmouth.Sound(np.asarray(x,float),SR); p=s.to_pitch_ac(time_step=.005,pitch_floor=lo,pitch_ceiling=hi,voicing_threshold=.35,octave_jump_cost=.6,voiced_unvoiced_cost=.2); return s,p
def tune(x,lo=110,hi=480):
    """Pitch every 5 ms, 0 where there is none."""
    _,p=pitch(x,lo,hi); return p.xs(),p.selected_array['frequency']
def cycles(x,lo=110,hi=480):
    """Where each cycle of the voice peaks, in samples."""
    s,p=pitch(x,lo,hi); q=call([s,p],'To PointProcess (cc)'); n=int(call(q,'Get number of points')); return np.array([call(q,'Get time from index',i+1) for i in range(n)])*SR
def flatten(x,P,lo=110,hi=480):
    """Same length, same words, one steady note. Where the voice is off (S, F, H, T), nothing is touched."""
    x=np.asarray(x,float); t=cycles(x,lo,hi); U=8; X=resample_poly(np.r_[np.zeros(2*P),x,np.zeros(2*P)],U,1); at=lambda c,o: X[np.clip(np.round((c+2*P+o)*U).astype(int),0,len(X)-1)]
    y=np.zeros(len(x)+4*P); runs=[]; i=0
    while i<len(t)-2:
        j=i
        while j+1<len(t) and t[j+1]-t[j]<SR/lo*1.15: j+=1
        if j-i>=3: runs.append((i,j))
        i=j+1
    for k in range(2,len(y)//P-2):
        c=(k-2)*P; r=next(((i,j) for i,j in runs if t[i]-P*.6<=c<=t[j]+P*.6),None)
        if r is None: hl=hr=P; src=float(c)
        else:
            i,j=r; m=i+int(np.argmin(np.abs(t[i:j+1]-c))); src=t[m]; a=t[m]-t[m-1] if m>i else t[m+1]-t[m]; b=t[m+1]-t[m] if m<j else t[m]-t[m-1]; hl=int(min(P,round(a))); hr=int(min(P,round(b)))
        o=np.arange(-hl,hr); w=np.r_[.5-.5*np.cos(np.pi*np.arange(hl)/hl), .5+.5*np.cos(np.pi*np.arange(hr)/hr)]; y[k*P-hl:k*P+hr]+=at(src,o)*w
    return y[2*P:2*P+len(x)]
