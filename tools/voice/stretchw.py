"""Turns a flat-pitched take into a slow-motion word: every sound that can be held is held, with a loop inside each hold. Marks say where."""
import json, numpy as np, soundfile as sf, sys, os
from stretch import feats, steady, cyc_voiced, cyc_noise, P, SR
from wordlist import W
STOP=set('bdɡptkʤʧ'); HISS=set('fshʃθ'); VOW=set('æɛɪɑʌiuə')
def segment(t):
    """Where each sound really starts and ends in the take: near where the model planned it (it runs about 60 ms ahead), at the sharpest change of spectrum."""
    J=json.load(open(f'takes/{t}_flat.json')); x,_=sf.read(f'takes/{t}_flat.wav'); ph=W[t]['ph']; b=np.array(J['b']); L,V,M,tt=feats(x)
    flux=np.r_[0,np.sqrt(np.mean(np.diff(M,axis=0)**2,axis=1))]; sm=np.convolve(flux,[.25,.5,1,.5,.25],'same')
    loud=tt[L>L.max()-38]; beg,end=max(0,loud[0]-.02),min(len(x)/SR,loud[-1]+.08)
    idx=[i for i,p in enumerate(ph) if p not in 'ˈː']; cuts=[beg]
    for a,c in zip(idx,idx[1:]):
        nom=b[c-1] if ph[c-1]=='ˈ' else b[c]; lo,hi=max(cuts[-1]+.025,nom-.12),nom+.0
        k=[q for q in range(len(tt)) if lo<=tt[q]<=hi]; 
        if not k: cuts.append(max(cuts[-1]+.03,nom-.06)); continue
        cuts.append(float(tt[max(k,key=lambda q: sm[q]-abs(tt[q]-(nom-.06))*60)]))
    cuts.append(end); return x,ph,idx,cuts,(L,V,M,tt)
def make(t, loop_s=.24, lead=.05):
    x,ph,idx,cuts,(L,V,M,tt)=segment(t); units=W[t]['units']; out=[]; total=0; pos=int(cuts[0]*SR); marks=[]
    def push(y):
        nonlocal total; out.append(np.asarray(y,float)); total+=len(y)
    push(np.zeros(int(lead*SR)))
    for u,(g,i,j) in enumerate(units):
        own=[k for k,q in enumerate(idx) if i<=q<j]; k=own[-1]; p=ph[idx[k]]; t0,t1=cuts[k],cuts[k+1]; last=u==len(units)-1
        if p in STOP:                                                         # can't be held: note where it starts
            marks.append(dict(g=g,at=total+int(cuts[own[0]]*SR)-pos)); continue
        start=total+int(cuts[own[0]]*SR)-pos; m=min(.025,(t1-t0)*.17); need=min(.065,max(.03,(t1-t0-2*m)*.8))
        if p in HISS:
            s=steady(x,t0+m,t1-m,need) or (0,t0+m,t1-m); a,c=s[1]-.02,s[2]+.02
            y,h,ls,le=cyc_noise(x,max(a,t0),min(c,t1),loop_s+.16); w=np.sqrt(np.linspace(0,1,h)); cut=int((s[1]+s[2])/2*SR); cut=max(cut,pos+h+10)
            head=x[pos:cut]; push(head[:-h]); y[:h]+=head[-h:]*w[::-1]; y[-h:]+=x[cut:cut+h]*w; base=total; push(y); marks.append(dict(g=g,at=start,ls=base+ls,le=base+le,go=base+len(y)-h)); pos=cut+h
        else:
            s=steady(x,t0+m,t1-m,need,True) or steady(x,t0+m,t1-m,need) or (0,t0+m,t1-m); a,c=s[1],max(s[2],s[1]+4*P/SR)
            y,st,ls,le,en=cyc_voiced(x,a,c,loop_s,calm=.15 if p in 'zvʤ' else .65); half=np.hanning(2*P+1)[:-1]; y[:P]+=x[st:st+P]*half[P:]; y[-P:]+=x[en:en+P]*half[:P]
            push(x[pos:st]); base=total; push(y); marks.append(dict(g=g,at=start,ls=base+ls,le=base+le,go=base+len(y)-P)); pos=en+P
    tail=x[pos:int(cuts[-1]*SR)].copy(); n=int(.02*SR); tail[-n:]*=np.linspace(1,0,n); push(tail); y=np.concatenate(out)
    return y,marks
