"""Small jobs on a recording: cut the silence off, even out the loudness, shorten long gaps. And: did a recognizer hear the right words?"""
import re, numpy as np
SR=24000
def loud(x,H=120): n=max(1,len(x)//H); return np.sqrt(np.mean(np.asarray(x[:n*H],float).reshape(n,H)**2,axis=1))
def trim(x,a=.04,b=.10,drop=42):
    r=loud(x); k=np.where(r>max(r.max()*10**(-drop/20),2e-4))[0]; y=np.asarray(x[max(0,k[0]*120-int(a*SR)):min(len(x),(k[-1]+1)*120+int(b*SR))],float).copy(); n=min(int(.008*SR),len(y)//4); m=min(int(.03*SR),len(y)//3); y[:n]*=np.linspace(0,1,n); y[-m:]*=np.linspace(1,0,m); return y
def silences(x, drop=36):
    """Every silence between two sounds: (length, start, end) in steps of 5 ms."""
    r = loud(x); q = r < max(r.max()*10**(-drop/20), 3e-4); out = []; i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]: j += 1
        if j > i > 0 and j < len(q): out.append((j-i, i, j))
        i = max(j, i+1)
    return out
def gaps(x,most=.55,to=.45):
    """No silence inside a line lasts longer than this."""
    out=[]; at=0
    for a,b in [(i*120,j*120) for n,i,j in silences(x) if n*.005>=most]: k=int(to*SR/2); s=x[at:a+k].copy(); e=x[b-k:b].copy(); n=min(240,k); s[-n:]*=np.linspace(1,0,n); e[:n]*=np.linspace(0,1,n); out+=[s,e]; at=b
    return np.concatenate(out+[x[at:]])
def level(x,db=-17.,peak=.89):
    """The same loudness for every clip, measured only where somebody is speaking."""
    n=int(.02*SR); k=len(x)//n; r=np.sqrt(np.mean(x[:k*n].reshape(k,n)**2,axis=1)) if k else np.array([.1]); r=r[r>r.max()*.1]; y=x*(10**(db/20)/(np.sqrt(np.mean(r**2))+1e-9)); p=np.abs(y).max()
    if p>peak: y=np.tanh(y/peak)*peak if p<peak*1.6 else y*(peak*1.25/p); y=np.clip(y,-peak,peak)
    f=int(.006*SR); y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f); return y
NUM={'0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten','11':'eleven','12':'twelve'}
def norm(t):
    t=t.lower().replace('’',"'").replace('okay','ok').replace('o.k.','ok').replace('moe','mo').replace("ed's",'eds').replace('grown up','grownup').replace('grown-up','grownup').replace('bye-bye','byebye').replace('bye bye','byebye').replace('shhh','sh').replace('shh','sh').replace('ding-dong','ding dong').replace('mustache','moustache')
    t=re.sub(r'\d+',lambda m:NUM.get(m.group(0),m.group(0)),t); return re.sub(r"[^a-z ]",' ',t.replace("'",'').replace('-',' ')).split()
def clear(ref,hyp):
    """1 when every word was heard, less for every word wrong, missing or added."""
    r,h=norm(ref),norm(hyp); D=np.zeros((len(r)+1,len(h)+1)); D[:,0]=range(len(r)+1); D[0]=range(len(h)+1)
    for i in range(len(r)):
        for j in range(len(h)): D[i+1,j+1]=min(D[i,j]+(r[i]!=h[j]),D[i,j+1]+1,D[i+1,j]+1)
    return max(0,1-D[-1,-1]/max(1,len(r)))
