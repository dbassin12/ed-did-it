import os, sherpa_onnx, numpy as np
from scipy.signal import resample_poly
A='asr/'
_w=_p=None
def whisper():
    global _w
    if _w is None: d=A+'sherpa-onnx-whisper-small.en/small.en-'; _w=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',language='en',num_threads=int(os.environ.get('TH','2')),tail_paddings=1000)
    return _w
def parakeet():
    global _p
    if _p is None: d=A+'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/'; _p=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',joiner=d+'joiner.int8.onnx',tokens=d+'tokens.txt',model_type='nemo_transducer',num_threads=int(os.environ.get('TH','2')))
    return _p
def hear(r, x, sr=24000, pad=.4):
    x=np.asarray(x,np.float32); x=np.concatenate([np.zeros(int(pad*sr)),x,np.zeros(int(pad*sr))]).astype(np.float32); x=resample_poly(x,2,3).astype(np.float32) if sr==24000 else x
    s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); return s.result.text.strip()
