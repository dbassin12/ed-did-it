"""Forced choice: how likely does Whisper think each word is, given the sound? P(bed) against P(bad), P(bid)..."""
import os, base64, numpy as np, onnxruntime as ort
from scipy.signal import resample_poly
D='asr/sherpa-onnx-whisper-small.en/small.en-'
_o=ort.SessionOptions(); _o.log_severity_level=3; _o.intra_op_num_threads=int(os.environ.get('TH','4'))
enc=ort.InferenceSession(D+'encoder.int8.onnx',_o,providers=['CPUExecutionProvider']); dec=ort.InferenceSession(D+'decoder.int8.onnx',_o,providers=['CPUExecutionProvider'])
ID={}; 
for l in open(D+'tokens.txt'):
    b,i=l.split(); ID[base64.b64decode(b).decode('utf8','replace')]=int(i)
WORD={i:t for t,i in ID.items()}
meta=enc.get_modelmeta().custom_metadata_map
SOT=[int(meta.get('sot',50257))]; NOTS=int(meta.get('no_timestamps',50362)); LAY=int(meta['n_text_layer']); ST=int(meta['n_text_state']); CTX=int(meta['n_text_ctx'])
def _mel():
    f=np.linspace(0,8000,201); hz2m=lambda h: np.where(h<1000,h*3/200,15+np.log(np.maximum(h,1e-9)/1000)/(np.log(6.4)/27)); m2hz=lambda m: np.where(m<15,m*200/3,1000*np.exp((np.log(6.4)/27)*(m-15)))
    p=m2hz(np.linspace(hz2m(np.array(0.)),hz2m(np.array(8000.)),82)); F=np.zeros((80,201))
    for i in range(80): a,b,c=p[i:i+3]; F[i]=np.maximum(0,np.minimum((f-a)/(b-a),(c-f)/(c-b)))*2/(c-a)
    return F
MEL=_mel()
def logmel(x):
    w=np.hanning(401)[:-1]; x=np.pad(x,200,mode='reflect'); n=(len(x)-400)//160; S=np.array([np.abs(np.fft.rfft(x[i*160:i*160+400]*w))**2 for i in range(n)]).T
    L=np.log10(np.maximum(MEL@S,1e-10)); L=np.maximum(L,L.max()-8); return ((L+4)/4).astype(np.float32)
def first(x, sr=24000):
    """Chance of every possible first word piece."""
    x=np.asarray(x,float); x=x/(np.abs(x).max()+1e-9)*.7; x=resample_poly(x,2,3) if sr==24000 else x; x=np.concatenate([np.zeros(6400),x,np.zeros(16000*2)])
    ck,cv=enc.run(None,{enc.get_inputs()[0].name:logmel(x)[None]}); B=ck.shape[1]
    z=np.zeros((LAY,1,CTX,ST),np.float32); i=[k.name for k in dec.get_inputs()]
    out=dec.run(None,dict(zip(i,[np.array([SOT+[NOTS]],np.int64),z,z,ck,cv,np.zeros(1,np.int64)])))[0][0,-1]
    p=np.exp(out-out.max()); return p/p.sum()
def words(p):
    """Add up spellings: ' bed', ' Bed', 'bed', 'Bed', ' BED'."""
    r={}
    for i in np.argsort(-p)[:400]:
        t=WORD.get(int(i),'').strip().lower()
        if t.isalpha(): r[t]=r.get(t,0)+float(p[i])
    return r
def prob(p,w):
    ids={ID.get(s) for s in (' '+w,' '+w.capitalize(),w,w.capitalize(),' '+w.upper(),w.upper())}-{None}; return float(sum(p[i] for i in ids))
class Ear:
    """Hear one clip once, then ask as many questions about it as you like."""
    def __init__(s, x, sr=24000):
        x=np.asarray(x,float); x=x/(np.abs(x).max()+1e-9)*.7; x=resample_poly(x,2,3) if sr==24000 else x; x=np.concatenate([np.zeros(6400),x,np.zeros(16000*2)])
        s.ck,s.cv=enc.run(None,{enc.get_inputs()[0].name:logmel(x)[None]}); s.z=np.zeros((LAY,1,CTX,ST),np.float32); s.i=[k.name for k in dec.get_inputs()]; s.memo={}
    def next(s, pre=()):
        if pre not in s.memo:
            o=dec.run(None,dict(zip(s.i,[np.array([SOT+[NOTS]+list(pre)],np.int64),s.z,s.z,s.ck,s.cv,np.zeros(1,np.int64)])))[0][0,-1]; p=np.exp(o-o.max()); s.memo[pre]=p/p.sum()
        return s.memo[pre]
    def say(s, text, pre=()):
        """Chance of this spelling, however Whisper cuts it into pieces."""
        if not text: return 1.
        p=s.next(pre); tot=0; opts=sorted(((float(p[ID[text[:k]]]),k) for k in range(1,len(text)+1) if text[:k] in ID),reverse=True)[:2]
        return sum(q*(s.say(text[k:],pre+(ID[text[:k]],)) if q>4e-3 else 0) for q,k in opts)
    def word(s, t): return sum(s.say(v) for v in {' '+t.lower(),' '+t.capitalize(),t.capitalize(),t.lower()})
    def choose(s, cands):
        r={c:s.word(c) for c in cands}; n=sum(r.values())+1e-12; return {c:v/n for c,v in r.items()}, sum(r.values())
