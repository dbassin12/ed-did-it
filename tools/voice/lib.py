"""Whole lines in Mo's voice, with the short e and short i of the reading words put right."""
import re, json, numpy as np
from ctl import run, timing, T, SR
SAY=[(r'\bMo\b','Moe'),(r'\bShhh!','Shhh.'),(r'\bBye bye\b','Bye-bye'),(r'’',"'")]
KEY=set('big dig hid bib did jig kid kick lid flip milk quick sit spin kiss six wig win swim zip in'.split())
def phon(text):
    for a,b in SAY: text=re.sub(a,b,text)
    return T.phonemize(text,'en-us')
def trim(x,thr=.006,a=.05,b=.12):
    i=np.where(np.abs(x)>thr)[0]; return x if not len(i) else x[max(0,i[0]-int(a*SR)):min(len(x),i[-1]+int(b*SR))]
def level(x,db=-17.,peak=.89,floor=.02):
    """Same loudness for every clip, measured only where somebody is speaking."""
    n=int(.02*SR); k=len(x)//n; r=np.sqrt(np.mean(x[:k*n].reshape(k,n)**2,axis=1)) if k else np.array([.1]); r=r[r>r.max()*.1]; y=x*(10**(db/20)/(np.sqrt(np.mean(r**2))+1e-9)); p=np.abs(y).max()
    if p>peak: y=np.tanh(y/peak*1.0)*peak if p<peak*1.6 else y*(peak*1.25/p); y=np.clip(y,-peak,peak)
    f=int(.006*SR); y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f); return y
def sentence(ph,voice='af_heart',speed=.62,e=.45,i=.35,keys=(),f0=None):
    mix={}
    for m in re.finditer(r'[^\s.,!?;:…—"]+',ph):
        w=m.group(0); 
        for k,c in enumerate(w):
            if c=='ɛ' and e and w[k+1:k+2]!='ɹ': mix[m.start()+k]=('ɪ',e)
            if c=='ɪ' and i and w.replace('ˈ','').replace('ˌ','') in keys and w[k-1:k] not in 'eaɔ': mix[m.start()+k]=('i',i)
    a,d,f,en=run(ph,voice=voice,speed=speed,mix=mix or None,f0=f0); return a.astype(float),d,mix
def split(text): return [s for s in re.findall(r'[^.!?…]+[.!?…]+["”]?|[^.!?…]+$',text) if s.strip()]
def line(text,gap=.42,**k):
    keys={re.sub('[ˈˌ]','',phon(w)).strip() for w in KEY}; out=[]
    for s in split(text): a,_,_=sentence(phon(s.strip()),keys=keys,**k); out+= [trim(a,b=.09),np.zeros(int(gap*SR))]
    return level(np.concatenate(out[:-1]))
