"""Records Mo's lines, checks each one with two recognizers, and tries again until both hear every word. rec.py me of"""
import sys, json, re, os, time, numpy as np, soundfile as sf
import lib; from lib import *; import hear, judge
from wordlist import W
me,of=int(sys.argv[1]),int(sys.argv[2]); only=sys.argv[3].split(',') if len(sys.argv)>3 else None
S=json.load(open('script.json')); os.makedirs('rec',exist_ok=True)
E2M=[('dʒ','ʤ'),('tʃ','ʧ'),('eɪ','A'),('aɪ','I'),('aʊ','W'),('oʊ','O'),('ɔɪ','Y'),('əl','ᵊl'),('ɚ','əɹ'),('ɜː','ɜɹ'),('ɐ','ə'),('ɾ','T'),('ː',''),('ɹɹ','ɹ')]
def mis(ph):
    for a,b in E2M: ph=ph.replace(a,b)
    return re.sub(r'dˈʌk\b','dˈək',ph)
def norm(t):
    t=t.lower().replace('’',"'").replace('okay','ok').replace('o.k.','ok').replace('mom','mom').replace('moe','mo').replace('ed\'s','eds').replace('grown up','grownup').replace('bye bye','byebye'); N={'0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','10':'ten'}
    t=re.sub(r'\d+',lambda m:N.get(m.group(0),m.group(0)),t); return re.sub(r"[^a-z ]",' ',t.replace("'",'').replace('-','')).split()
def clear(ref,hyp):
    r,h=norm(ref),norm(hyp); D=np.zeros((len(r)+1,len(h)+1)); D[:,0]=range(len(r)+1); D[0]=range(len(h)+1)
    for i in range(len(r)):
        for j in range(len(h)): D[i+1,j+1]=min(D[i,j]+(r[i]!=h[j]),D[i,j+1]+1,D[i+1,j]+1)
    return max(0,1-D[-1,-1]/max(1,len(r)))
KEYS={re.sub('[ˈˌ]','',mis(phon(w))).strip() for w in KEY}
def quiet_end(t,last):
    """This voice breathes out after the last sound, and the breath sounds like an S ("a big red vans"). This ends the sentence where its last sound ends."""
    if last in 'sʃfθzʧʤ': return t
    W,H=720,120; n=(len(t)-W)//H; F=np.stack([t[i*H:i*H+W] for i in range(n)])*np.hanning(W); P=np.abs(np.fft.rfft(F,1440,axis=1))**2; f=np.fft.rfftfreq(1440,1/SR); db=lambda m: 10*np.log10(P[:,m].sum(1)+1e-9)
    lo,hi,al=db((f>80)&(f<900)),db(f>3500),db(f>80); r=np.fft.irfft(P,axis=1); per=r[:,60:320].max(1)/(r[:,0]+1e-9)          # per: how much like a voice, 0 to 1
    v=np.where((lo>lo.max()-24)&(per>.45)&(hi<lo-6))[0]; k=int(v[-1])
    if last in 'ptkbdɡ':                                                       # a stop: the burst belongs to it, and a little of the breath
        q=al[k+1:k+45]; b=k+1+int(np.argmax(q)) if len(q) else k; end=(b*H+W/2)/SR+.045; fade=.05
    else: end=(k*H+W/2)/SR-.005; fade=.045
    e=min(len(t),int((end+fade)*SR)); y=t[:e].copy(); m=min(int(fade*SR),len(y)); y[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2; return np.concatenate([y,np.zeros(int(.08*SR))])
def speak(text,speed,e,i,mapit,at=None,ed=0):
    out=[]; spans=[]; pos=0
    for s in split(text):
        ph=phon(s.strip()); ph=mis(ph) if mapit else ph; mix={}
        for m in re.finditer(r'[^\s.,!?;:…—"]+',ph):
            w=m.group(0); bare=re.sub('[ˈˌ]','',w)
            for k,c in enumerate(w):
                if c=='ɛ' and w[k+1:k+2]!='ɹ': mix[m.start()+k]=('ɪ',e)
                if c=='ɪ' and bare in KEYS and not(k and w[k-1] in 'eaɔ'): mix[m.start()+k]=('i',i)
                if bare=='dək' and c=='ə': mix[m.start()+k]=('ʊ',.45)
        mix={k:v for k,v in mix.items() if v[1]>0}
        d=timing(ph,'af_heart',speed,at,mix).copy(); d[0]=17; d[-1]=min(d[-1],16)
        for m in re.finditer(r'(?<![^\s])ˈ?ɛd(?![^\s.,!?;:…—])',ph):                     # a longer, clearer Ed
            q=1+m.start()+m.group(0).index('ɛ'); d[q]+=ed
        pass      # a longer lead-in than this, and the voice says "uh" before the first word
        a,d,f,en=run(ph,speed=speed,dur=d,mix=mix or None,at=at); a=a.astype(float); c=np.cumsum(d)*.025; st=int((c[0]-.11)*SR)
        loud=np.where(np.abs(a)>.006)[0]; t=a[st:min(len(a),loud[-1]+int(.12*SR))].copy(); t[:240]*=np.linspace(0,1,240); t=quiet_end(t,re.sub(r'[^a-zA-Zɡʃθðŋɹʤʧæɛɪɑʌəɔʊᵊ]','',ph)[-1])
        for m in re.finditer(r'[^\s.,!?;:…—"]+',ph): spans.append((re.sub('[ˈˌ]','',m.group(0)),pos/SR+c[m.start()]-st/SR,pos/SR+c[m.end()]-st/SR))
        out+=[t,np.zeros(int(.42*SR))]; pos+=len(t)+int(.42*SR)
    return level(np.concatenate(out[:-1])),spans
def jobs():
    for k,t in S['lines'].items(): yield 'l-'+k,t,None
    for w,t in S['say'].items(): yield 's-'+w,t,w
    for k,t in S['pages'].items(): yield 'p-'+k,t,None
todo=[j for j in jobs() if (only is None or j[0] in only)][me::of]
if __name__=='__main__':
    Wh,Pa=hear.whisper(),hear.parakeet(); t0=time.time()
    for id,text,word in todo:
        if os.path.exists(f'rec/{id}.json') and only is None and 'ed' in json.load(open(f'rec/{id}.json')) and json.load(open(f'rec/{id}.json'))['text']==text: continue
        if time.time()-t0>float(os.environ.get('MAX','1700')): print('stopped for time'); break
        best=None; cont=text.rstrip().endswith('…'); full=text.replace('…',', ball.') if cont else text
        for speed,e,i,mapit,ed in ((.62,.45,.4,True,0),(.62,.45,.4,True,3),(.66,.3,.4,True,2),(.62,.3,.25,True,4),(.66,.45,.4,False,1),(.7,.55,.5,True,3),(.62,.15,.3,True,3),(.66,.2,.1,False,2),(.7,.35,.3,True,5)):
            x,sp=speak(full,speed,e,i,mapit,None,ed); q=hear.hear(Pa,x); cut=(lambda h: ' '.join(norm(h)[:-1])) if cont else (lambda h: h); ref=text if cont else full; cq=clear(ref,cut(q)); a=hear.hear(Wh,x) if cq>.999 else ''; c=cq*.6+(clear(ref,cut(a)) if a else 0)*.4   # the quick recognizer first, the other one only if that heard every word
            if best is None or c>best['c']+.001: best=dict(id=id,ed=ed,text=text,c=round(c,3),how=[speed,e,i,mapit,ed],heard=[q,a],spans=[(w,round(float(s),3),round(float(z),3)) for w,s,z in sp],full=full); bx=x
            if c>=.94: break
        if cont:                                                            # stop where the borrowed word would begin
            end=best['spans'][-2][2]+.10; bx=bx[:int(end*SR)].copy(); n=int(.05*SR); bx[-n:]*=np.linspace(1,0,n)
        sf.write(f'rec/{id}.wav',bx,SR); json.dump(best,open(f'rec/{id}.json','w'),ensure_ascii=False); print(id,best['c'],best['how'],'' if best['c']>=.94 else [text,*best['heard']],flush=True)
