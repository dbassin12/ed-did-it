"""Cuts every clip out of the packed MP3s the way the game does, and has a recognizer listen. verify.py me of"""
import sys, json, re, subprocess, numpy as np, hear
ME,OF=int(sys.argv[1]),int(sys.argv[2]); V='../../voice/'; ix=json.load(open(V+'index.json')); S=json.load(open('script.json')); P=hear.parakeet(); SR=24000
def bank(n,_c={}):
    if n not in _c:
        x=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',V+n+'.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32); at=int(np.argmax(np.abs(x[:int(.3*SR)]))); _c[n]=(x,at/SR-.1)
    return _c[n]
norm=lambda t: re.sub(r"[^a-z' ]",' ',t.lower().replace('-',' ').replace('’',"'")).replace("'",'').split()
want={}
L=S['lines']; 
for k,v in L.items(): want['l-'+k]=v; want[k]=v
for k,v in S.get('say',{}).items(): want['s-'+k]=v
for k,v in S.get('pages',{}).items(): want['p-'+k]=v
for k in S['words']: want['w-'+k]=k
for k,v in S['like'].items(): want['like-'+k]=v
E2=dict(E='e'); ids=sorted(ix['cuts'],key=lambda i:(ix['cuts'][i][0],i))[ME::OF]; n=ok=0; miss=[]
for i in ids:
    b,s,d=ix['cuts'][i]; x,late=bank(b); y=x[int((s+late)*SR):int((s+late+d)*SR)]; t=hear.hear(P,y); w=want.get(i); pk=float(np.abs(y).max()) if len(y) else 0
    if pk<.05 or abs(len(y)/SR-d)>.02: print('SILENT OR CUT',i,pk,len(y)/SR,d)
    if w is None: miss.append(i); continue
    n+=1; a,h=norm(w),norm(t); good=a==h; ok+=good
    if not good: print(f'{i:14s} want: {w} | heard: {t}',flush=True)
print('checked',n,'exact',ok,'| no text to compare:',' '.join(miss),flush=True)
