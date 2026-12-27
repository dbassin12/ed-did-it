"""Letter names, letter sounds, the picture words, numbers, and what Ed says. sounds.py names|sounds|like|numbers|ed"""
import sys, json, re, os, numpy as np, soundfile as sf
what=sys.argv[1]; sys.argv=['rec.py','0','1']
from rec import *; import say; from say import word, PRE; from stretch import feats
from wordlist import W
def fade(x,a=.008,b=.02):
    x=x.copy(); n=max(1,int(a*SR)); m=max(1,int(b*SR)); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
def tidy(x,thr=.006,a=.03,b=.08): return lib.trim(x,thr,a,b)
def put(id,x,c,info): sf.write(f'rec/{id}.wav',x,SR); json.dump(dict(id=id,c=round(float(c),3),info=info),open(f'rec/{id}.json','w'),ensure_ascii=False); print(id,round(float(c),3),round(len(x)/SR,2),info,flush=True)
def mixes(ph,e=.5,i=.45): return {k:v for k,v in {'ɛ':('ɪ',e),'ɪ':('i',i)}.items() if k in ph}
if what=='names':
    NAME=dict(a='ˈA',b='bˈi',c='sˈi',d='dˈi',e='ˈi',f='ˈɛf',g='ʤˈi',h='ˈAʧ',i='ˈI',j='ʤˈA',k='kˈA',l='ˈɛl',m='ˈɛm',n='ˈɛn',o='ˈO',p='pˈi',q='kjˈu',r='ˈɑɹ',s='ˈɛs',t='tˈi',u='jˈu',v='vˈi',w='dˈʌbᵊlju',x='ˈɛks',y='wˈI',z='zˈi')
    OK=dict(a='a ay eh',b='b be bee',c='c see sea',d='d dee',e='e ee',f='f ef eff',g='g gee',h='h aitch',i='i eye',j='j jay',k='k kay',l='l el ell',m='m em',n='n en',o='o oh',p='p pea pee',q='q queue cue',r='r are',s='s es ess',t='t tea tee',u='u you',v='v',w='w double',x='x ex',y='y why',z='z zee')
    for l,ph in NAME.items():
        best=None
        for sp in (.75,.85,.65):
            for e in ((.5,.65,.35) if 'ɛ' in ph else (0,)):
                x,b,f=word(ph,speed=sp,mix={'ɛ':('ɪ',e)} if e else None); r=judge.words(judge.Ear(x).next()); s=sum(r.get(w,0) for w in OK[l].split()); top=sorted([(round(float(v),2),k) for k,v in r.items()],reverse=True)[:3]
                if best is None or s>best[0]: best=(s,x,(sp,e,top))
            if best[0]>.9: break
        put('a-'+l,level(tidy(best[1])),best[0],best[2])
if what=='like':
    ONLY=sys.argv[3:] if len(sys.argv)>3 else None
    for l,t in S['like'].items():
        ph=mis(phon(t)).strip().rstrip('.'); best=None; Pa=hear.parakeet()
        for pre in ('ɪt lˈʊks lˈIk ɐ ',PRE,'ɪt sˈɛz, '):
            for sp in (.75,.85):
                x,b,f=word(ph,speed=sp,pre=pre,post='!',mix=mixes(ph,.45,.35)); x=tidy(x); h=hear.hear(Pa,level(x.copy())); c=clear(t,h)
                if l=='j' and norm(h)==['joey']: c=1
                if best is None or c>best[0]: best=(c,x,(pre,sp,h))
                if c==1: break
            if best[0]==1: break
        put('like-'+l,level(best[1]),best[0],best[2])
if what=='numbers':
    PH=['zˈɪɹO','wˈʌn','tˈu','θɹˈi','fˈɔɹ','fˈIv','sˈɪks','sˈɛvən','ˈAt','nˈIn','tˈɛn','ɪlˈɛvən','twˈɛlv']; Pa=hear.parakeet()
    for n,(t,ph) in enumerate(zip(S['numbers'],PH)):
        best=None
        for sp in (.75,.85,.65):
            x,b,f=word(ph,speed=sp,post='!',mix=mixes(ph,.5,.5) if n!=0 else None); x=tidy(x); h=hear.hear(Pa,level(x.copy())); c=clear(t,h) if norm(h)!=[str(n)] else 1; r=judge.Ear(x).word(t); s=c*.5+r*.5
            if best is None or s>best[0]: best=(s,x,(sp,h,round(float(r),2)))
            if s>.9: break
        put(f'n-{n}',level(best[1]),best[0],best[2])
if what=='ed':
    R='ed add id bed aid head it at'.split(); up=lambda *p: (lambda n: np.interp(np.linspace(0,1,n),np.linspace(0,1,len(p)),p))
    def ed(curve,speed,voice,m,ph='ˈɛd',post='!',dur=None):
        pre='ɪt sˈɛz, '; s=pre+ph+post; at=[len(pre)+i for i,q in enumerate(ph) if q=='ɛ']; mx={k:('ɪ',m) for k in at}; d=timing(s,voice,speed,None,mx).copy(); n0=len(pre)+1; d[n0-1]=max(d[n0-1],10)
        if dur: 
            for i,q in enumerate(ph):
                if q=='ɛ': d[n0+i]=dur
        c=np.cumsum(d); a0=int(c[n0-1])*2; a1=int(c[n0+len(ph)-1])*2
        def f0(f,_): g=f.copy(); k=curve(a1-a0+8); lo=max(0,a0-4); seg=g[lo:lo+len(k)]; g[lo:lo+len(k)]=np.where(True,k[:len(seg)],seg); return g
        a,_,_,_=run(s,voice=voice,dur=d,f0=f0,mix=mx); st=int((c[n0-1]*.025-.12)*SR); return tidy(a.astype(float)[st:])
    WANT=dict(hi=(up(300,385,350,280),.85,10),ask=(up(285,300,360,420),.8,11),sad=(up(310,285,245,215),.72,13),sleepy=(up(270,250,220,195),.62,16),wow=None,gab=None); one={}
    for k,w in WANT.items():
        if not w: continue
        best=None
        for voice in ('af_bella','af_heart','af_nicole:.4+af_bella:.6'):
            for m in (.5,.6,.7,.4):
                x=ed(w[0],w[1],voice,m,dur=w[2],post='?' if k=='ask' else '!'); r,tot=judge.Ear(x).choose(R); s=r['ed']*min(1,tot/.4)
                if best is None or s>best[0]: best=(s,x,(voice,m,round(tot,2),{a:round(v,2) for a,v in r.items() if v>.03}))
            if best[0]>.85: break
        one[k]=best; put('ed-'+k,level(best[1]),best[0],best[2])
    voice,m=one['hi'][2][:2]; j=lambda cs,gap: np.concatenate(sum([[level(c.copy()),np.zeros(int(gap*SR))] for c in cs],[])[:-1])
    a=ed(up(310,370,320),.95,voice,m,dur=7); b=ed(up(350,450,350),.9,voice,m,dur=10); put('ed-wow',j([a,b],.06),1,'two')
    cs=[up(300,350,290),up(370,330,300),up(280,310,380),up(390,410,340),up(330,275,260),up(290,380,430),up(410,340,260)]; put('ed-gab',j([ed(c,1.05,voice,m,dur=5+(i%3)*2) for i,c in enumerate(cs)],.05),1,'seven')
if what=='sounds':
    import stretchw; from stretchw import make
    os.makedirs('takes',exist_ok=True)
    EXTRA=dict(up=('ˈʌp',[['u',0,2],['p',2,3]]),not_=('nˈɑt',[['n',0,1],['o',1,3],['t',3,4]]),odd=('ˈɑd',[['o',0,2],['d',2,3]]))
    for t,(ph,u) in EXTRA.items():
        W[t]=dict(ltr='extra',ph=ph,units=u); x,b,f=word(ph,speed=.8,hz=200); sf.write(f'takes/{t}_flat.wav',x,SR); json.dump(dict(p=1,b=[float(v) for v in b]),open(f'takes/{t}_flat.json','w'))
    HELD=dict(a='add',e='Ed',i='in',o='on',u='up',f='fan',h='hat',l='leg',m='mom',n='not_',r='red',s='sad',v='van',w='wet',y='yes',z='zip')
    for l,t in HELD.items():
        y,mk=make(t,loop_s=.24); k=mk[0]; long=.36 if l=='h' else .62; e=min(k['le'],k['at']+int(long*SR)); x=fade(y[max(0,k['at']-int(.01*SR)):e],.012,.11); put('snd-'+l,level(x,-17 if l not in 'hf' else -21),1,t)
    x,_=sf.read('takes/box_nat.wav'); J=json.load(open('takes/box_nat.json')); L,V,M,tt=feats(x); b=J['b']; ph=W['box']['ph']; a=b[-3]-.06       # x: from the K closure to the end of the S
    x=x[int((a+.0)*SR):]; i=np.where(np.abs(x)>.004)[0]; put('snd-x',level(fade(x[:min(len(x),i[-1]+600)],.03,.05),-19),1,'box')
    y,mk=make('quack'); k=mk[0]; put('snd-q',level(fade(y[k['at']:min(k['ls']+int(.10*SR),k['le'])],.004,.08)),1,'quack')
    for l,p in dict(b='b',c='k',d='d',g='ɡ',j='ʤ',k='k',p='p',t='t').items():
        x,b,f=word(p+'ˈʌ',speed=.8,hz=200); L,V,M,tt=feats(x); h=np.convolve(np.abs(np.diff(x,prepend=0)),np.ones(96)/96,'same'); a=max(0,int((b[0]-.16)*SR)); z=int((b[1]+.05)*SR); r=h[a:z]; top=r.max(); on=a+int(np.where(r>top*.35)[0][0])   # on: the burst
        v=np.where((tt>on/SR+.004)&(V>.9)&(L>L.max()-14))[0]; voice=tt[v[0]] if len(v) else on/SR+.05
        end=max(voice+.075,on/SR+.10); st=on-int((.045 if l in 'bdgj' else .012)*SR); y=x[st:int(end*SR)]; put('snd-'+l,level(fade(y,.006,.055),-18),1,(round(on/SR,3),round(voice,3),round(end,3)))
