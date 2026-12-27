"""Packs every recording into a few MP3s, with voice/index.json telling where each one is. Checks them by unpacking again.
pack.py --add NAME puts only the recordings found here into one new file, NAME.mp3, and leaves the others where they are."""
import json, os, sys, subprocess, numpy as np, soundfile as sf, lameenc
from wordlist import W
from lib import level
SR=24000; OUT='../../voice'; GAP=.13; os.makedirs(OUT,exist_ok=True); S=json.load(open('script.json')); banks={}; missing=[]; ADD=sys.argv[2] if sys.argv[1:2]==['--add'] else None
def add(bank,id,f,lead=0,**k):
    if not os.path.exists(f): missing.append(id); return
    x,_=sf.read(f); banks.setdefault(ADD or bank,[]).append((id,x,k))
small=[w for w,v in W.items() if v['ltr']=='small']; words=[w for w in W if w not in small and W[w]['ltr']!='extra']; letter=lambda w: max('h',max((u[0].lower() if u[0]!='qu' else 'q')[0] for u in W[w]['units'] for u in [u]) if True else '')
letter=lambda w: max(['h']+[c for g,_,_ in W[w]['units'] for c in (['q'] if g=='qu' else g.lower())])
for k in S['lines']: add('mo','l-'+k,f'rec/l-{k}.wav')
for k in ('hi','ask','wow','sad','gab','sleepy'): add('mo','ed-'+k,f'rec/ed-{k}.wav')
for l in 'abcdefghijklmnopqrstuvwxyz':
    for p in ('a','snd','like'): add('abc',f'{p}-{l}',f'rec/{p}-{l}.wav')
for n in range(13): add('abc',f'n-{n}',f'rec/n-{n}.wav')
for w in words+small: add('words','w-'+w,f'takes/{w}_nat.wav',natural=1)
add('words','w-a','rec/snd-u.wav')
for w in words:
    add('w-'+letter(w),'s-'+w,f'rec/s-{w}.wav'); add('w-'+letter(w),w,f'slow/{w}.wav',slow=json.load(open(f'slow/{w}.json')) if os.path.exists(f'slow/{w}.json') else [])
for k in S['pages']: add('book','p-'+k,f'rec/p-{k}.wav')
for w in small: add('book',w,f'slow/{w}.wav',slow=json.load(open(f'slow/{w}.json')) if os.path.exists(f'slow/{w}.json') else [])
def tidy(x,a=.03,b=.07,thr=.006):
    i=np.where(np.abs(x)>thr)[0]; return x[max(0,i[0]-int(a*SR)):min(len(x),i[-1]+int(b*SR))]
def soft(x,ms=45):
    """A clip that starts at full strength sounds as if it had a little "b" in front ("red" was heard as "bread"), so it gets a soft start."""
    n=int(ms/1000*SR); h=int(.008*SR)
    if len(x)<4*n or np.sqrt(np.mean(x[int(.006*SR):int(.006*SR)+h]**2))<.012: return x
    y=x.copy(); y[:n]*=np.linspace(0,1,n)**1.5; softened.append(1); return y
softened=[]
cuts={}; slow={}; total=0
for name,items in banks.items():
    click=np.sin(np.linspace(0,np.pi,int(.0012*SR)))*.95; out=np.zeros(int(.36*SR)); out[int(.1*SR)-len(click)//2:][:len(click)]=click; parts=[out]; pos=len(out); where={}
    for id,x,k in items:
        x=level(tidy(x)) if k.get('natural') else level(x) if 'slow' in k else x; x=soft(x); r=round(pos/SR,4),round(len(x)/SR,3)
        if 'slow' in k: slow[id]=[name,*r,[{q:(v if q=='g' else round(v/SR,4)) for q,v in m.items()} for m in k['slow']]]
        else: cuts[id]=[name,*r]
        where[id]=(pos,x); parts+=[x,np.zeros(int(GAP*SR))]; pos+=len(x)+int(GAP*SR)
    y=np.concatenate(parts); e=lameenc.Encoder(); e.set_bit_rate(48); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2); raw=bytes(e.encode((np.clip(y,-1,1)*32767).astype(np.int16).tobytes())+e.flush()); open(f'{OUT}/{name}.mp3','wb').write(raw); total+=len(raw)
    z=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{OUT}/{name}.mp3','-f','f32le','-ar',str(SR),'-'],capture_output=True).stdout,np.float32); late=int(np.argmax(np.abs(z[:int(.3*SR)])))-int(.1*SR); worst=0
    for id,(p,x) in where.items():
        m=int(np.argmax(np.abs(x))); q=max(0,m-900); a=x[q:q+1800]; w=z[p+late+q-60:p+late+q+60+len(a)]; best=int(np.argmax(np.correlate(w,a,"valid")))-60 if len(w)>=len(a)+120 else 0; worst=max(worst,abs(best))
    print(f'{name:6s} {len(items):3d} clips {len(y)/SR:6.1f} s {len(raw)/1024:6.0f} KB  late {late/SR*1000:.1f} ms  worst {worst/SR*1000:.1f} ms',flush=True)
if ADD: old=json.load(open(f'{OUT}/index.json')); cuts={**old['cuts'],**cuts}; slow={**old['slow'],**slow}
json.dump(dict(cuts=cuts,slow=slow),open(f'{OUT}/index.json','w'),ensure_ascii=False,separators=(',',':'))
q=lameenc.Encoder(); q.set_bit_rate(32); q.set_in_sample_rate(SR); q.set_channels(1); q.set_quality(2); open(f'{OUT}/quiet.mp3','wb').write(bytes(q.encode(np.zeros(SR,np.int16).tobytes())+q.flush()))
print('soft starts',len(softened)); print('total',round(total/1024/1024,2),'MB;','added '+' '.join(k[0] for k in banks.get(ADD,[])) if ADD else f'missing {len(missing)} {missing[:40]}')
