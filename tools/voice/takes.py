"""Records single words, each at a natural pitch ("nat") and at a flat one ("flat", for the cart), and keeps the take the recognizer is surest of. takes.py me of word,word"""
import sys, json, os, numpy as np, soundfile as sf
from say import *; import judge; from wordlist import W
os.makedirs('takes',exist_ok=True)
RIVAL={'Ed':'ed add ad id head aid it','beg':'beg bag big bake back','hen':'hen hand han him ham in hint hey','duck':'duck dock dark deck doc dog','win':'win when wind we one wen','six':'six sex sicks sax sick','bib':'bib bid bit bab babe big beep','lid':'lid led lit live lead let',
'gab':'gab gap cab jab gag gave','dab':'dab tab dap dad debt','and':'and end in ant hand an','in':'in and end an on him it','on':'on an in own un hon','got':'got god get gut cot','sat':'sat set said sad sit','ran':'ran rain rand run wren','add':'add ad ed at had','yak':'yak yeah back yack','ten':'ten tan tin tent','cab':'cab cap tab cub'}
PRES=['ðə wˈɜɹd ɪz, ','ɪt sˈɛz, ','aɪ kæn ɹˈid ɪt. ','aɪ sˈɛd, ']
me,of=int(sys.argv[1]),int(sys.argv[2]); jobs=[(t,k) for t in sys.argv[3].split(',') for k in ('nat','flat')][me::of]
def score(x,t):
    e=judge.Ear(x); r,tot=e.choose(RIVAL.get(t,t.lower()).split()); c=r[t.lower()]; return c*(.4+.6*min(1,tot/.8)), c, tot, sorted(r.items(),key=lambda z:-z[1])[:3]
for t,kind in jobs:
    ph=W[t]['ph']; hz=200 if kind=='flat' else None; fn=f'takes/{t}_{kind}'; best=None
    if os.path.exists(fn+'.wav'): x,_=sf.read(fn+'.wav'); s,c,tot,top=score(x,t); best=(s,None); print(t,kind,'was',round(s,3),round(c,3),round(tot,2),top,flush=True)
    ms=[('ɛ','ɪ',m) for m in (.55,.6,.65,.7,.75,.45)] if 'ɛ' in ph else [('ɪ','i',m) for m in (.5,.6,.55,.65,.4,.7,0)] if 'ɪ' in ph else [('ʌ',a,m) for a,m in (('ə',.4),('ə',.7),('ə',1.),('ʊ',.2),('ʊ',.35),('ɜ',.3),('ɜ',.5))] if 'ʌ' in ph else [None]
    sps=(.8,.7,.9) if ms==[None] else (.8,.9) if len(ms)<7 else (.8,)
    for pre in PRES:
        for sp in sps:
            for m in ms:
                x,b,f=word(ph,speed=sp,hz=hz,pre=pre,mix={m[0]:(m[1],m[2])} if m else None); s,c,tot,top=score(x,t)
                if best is None or s>best[0]+.004:
                    best=(s,(x,dict(p=round(s,3),pre=pre,sp=sp,mix=m,b=[round(float(v),4) for v in b],top=[(a,round(float(v),2)) for a,v in top])))
                if best[0]>.97: break
            if best[0]>.97: break
        if best[0]>.97: break
    if best[1]: x,j=best[1]; sf.write(fn+'.wav',x,SR); json.dump(j,open(fn+'.json','w'),ensure_ascii=False); print(t,kind,'now',j['p'],j['mix'],j['sp'],PRES.index(j['pre']),j['top'],flush=True)
    else: print(t,kind,'kept',flush=True)
