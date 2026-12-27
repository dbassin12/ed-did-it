"""An ear for one thing only: is this vowel the one in bed, in bad, or in did? It learns from the single words, which two recognizers already agreed on."""
import numpy as np, soundfile as sf, os
from scipy.fft import dct
from scipy.signal import resample_poly
SR=24000
SETS=dict(e='Ed fed bed egg beg jet vet leg bell red wet fell yes'.split(), a='bad dad bag had cab dab add gab hat cat sad cap quack'.split(), i='big dig hid bib did jig kid kick sit six zip wig kiss lid'.split())
def _bank(n=26,N=1024,lo=150,hi=5500):
    m=lambda f: 2595*np.log10(1+f/700); h=lambda q: 700*(10**(q/2595)-1); p=h(np.linspace(m(lo),m(hi),n+2)); f=np.fft.rfftfreq(N,1/SR); return np.array([np.maximum(0,np.minimum((f-p[i])/(p[i+1]-p[i]),(p[i+2]-f)/(p[i+2]-p[i+1]))) for i in range(n)])
B=_bank()
def feats(x):
    """One row for every 5 ms: the shape of the sound, without how loud it is."""
    x=np.asarray(x,float); W,H=720,120; n=max(1,(len(x)-W)//H+1); x=np.pad(x,(0,max(0,W-len(x)))); F=np.stack([x[i*H:i*H+W] for i in range(n)])*np.hanning(W); P=np.abs(np.fft.rfft(F,1024,axis=1))**2; L=np.log(P@B.T+1e-8); return dct(L,type=2,norm='ortho',axis=1)[:,1:14], 10*np.log10(P.sum(1)+1e-9)
def middle(x):
    """The steady part of the vowel of a single word: the loudest stretch."""
    f,e=feats(x); k=np.where(e>e.max()-5)[0]; k=k[(k>=k[0])]; a,b=k[0],k[-1]; n=b-a; return f[a+int(n*.25):a+int(n*.65)+1]
class Vowel:
    def __init__(s,skip=()):
        X,y=[],[]
        for c,(k,ws) in enumerate(SETS.items()):
            for w in ws:
                if w in skip: continue
                x,_=sf.read(f'takes/{w}_nat.wav'); m=middle(x); X.append(m); y+=[c]*len(m)
        X=np.concatenate(X); y=np.array(y); s.mu=np.array([X[y==c].mean(0) for c in range(3)]); C=sum((X[y==c]-s.mu[c]).T@(X[y==c]-s.mu[c]) for c in range(3))/len(X); s.P=np.linalg.inv(C+np.eye(C.shape[0])*np.trace(C)/C.shape[0]*.15)
    def p(s,F):
        d=np.array([[-.5*(f-m)@s.P@(f-m) for m in s.mu] for f in np.atleast_2d(F)]).mean(0)*.5; q=np.exp(d-d.max()); return dict(zip('eai',(q/q.sum()).round(3)))
    def at(s,x,a,z):
        """The vowel between these two times (seconds)."""
        n=z-a; return s.p(feats(x[int((a+n*.25)*SR):int((a+n*.75)*SR)])[0])
if __name__=='__main__':
    ok=n=0
    for k,ws in SETS.items():
        r=[]
        for w in ws: x,_=sf.read(f'takes/{w}_nat.wav'); p=Vowel(skip=(w,)).p(middle(x)); n+=1; ok+=max(p,key=p.get)==k; r.append(f'{w} {p[k]:.2f}')
        print(k,'  '.join(r))
    print('right when the word itself was left out:',ok,'of',n)
