"""Records with Google's Gemini voices. The key is read from GEMINI_API_KEY. Every recording is kept in raw/, so nothing is asked for twice.
Google allows 10 recordings a minute and 100 a day for each model, so one recording holds about ten lines with a long pause after each, and apart() cuts it at those pauses again."""
import base64, fcntl, hashlib, io, json, os, time
import numpy as np, soundfile as sf
from clean import SR, silences
MODEL = os.environ.get('MODEL', 'gemini-3.8-flash-tts'); BASE = os.environ.get('GEMINI_BASE', 'https://generativelanguage.googleapis.com')
PAUSE = ' <long pause>'; LISTEN = bool(os.environ.get('LISTEN'))                    # LISTEN=1: use what is in raw/ and never ask
class Full(Exception): """Today's share is used up. It starts again at midnight, Pacific time."""
def post(path, body):
    import requests
    last = ''
    for n in range(6):
        try: r = requests.post(f'{BASE}/v1beta/{path}', headers={'x-goog-api-key': os.environ['GEMINI_API_KEY']}, json=body, timeout=180)
        except (requests.ConnectionError, requests.Timeout) as e: last = repr(e); time.sleep(4*(n+1)); continue
        if r.status_code == 200: return r.json()
        last = f'{r.status_code} {r.text[:300]}'
        if r.status_code == 429 and 'per day' in r.text: raise Full(last)
        if r.status_code == 429: time.sleep(min(70, float(r.headers.get('retry-after') or 20)+1))
        elif r.status_code >= 500: time.sleep(5*(n+1))
        else: break
    raise RuntimeError(last)
def turn(pace=6.1):
    """Everything that records shares one clock, so that together it stays under 10 a minute."""
    with open('raw/.clock', 'a+') as f:
        fcntl.flock(f, fcntl.LOCK_EX); f.seek(0); at = max(time.time(), float(f.read() or 0)); f.seek(0); f.truncate(); f.write(str(at+pace))
    time.sleep(max(0, at-time.time()))
def voice(who):
    """The id of a voice made with design(), or else the name of one of Google's own voices."""
    return json.load(open('voices.json')).get(who, {'id': who})['id'] if os.path.exists('voices.json') else who
def record(parts, who, take=0):
    """parts: [(text, style)], said one after another in one recording."""
    os.makedirs('raw', exist_ok=True); v = voice(who); fn = f"raw/{hashlib.sha1(json.dumps([MODEL, v, parts, take]).encode()).hexdigest()[:16]}.wav"
    if not os.path.exists(fn):
        if LISTEN: raise FileNotFoundError('not recorded yet')
        turn(); r = post('interactions', dict(model=MODEL, input=[dict(type='text', text=t, annotations=[dict(type='speech_metadata', style=s)]) for t, s in parts], response_format=dict(type='audio'), generation_config=dict(speech_config=[dict(voice=v)])))
        b = next(base64.b64decode(c['data']) for s in r['steps'] for c in s.get('content', []) if c.get('type') == 'audio'); x, sr = sf.read(io.BytesIO(b)); assert sr == SR
        json.dump(dict(parts=parts, voice=v, take=take, tokens=r['usage']['total_output_tokens']), open(fn[:-3]+'json', 'w'), ensure_ascii=False); sf.write(fn, x, SR)
    x, _ = sf.read(fn); return x if x.ndim == 1 else x.mean(1)
def apart(x, n):
    """Cuts at the n-1 longest silences. Also says how many times longer the shortest of these is than the longest silence inside a line: under 1.2 it is a guess."""
    g = sorted(silences(x), reverse=True)
    if len(g) < n-1: return None, 0
    if n == 1: return [x], 9
    at = [0]+sorted((a+b)//2*120 for _, a, b in g[:n-1])+[len(x)]; rest = g[n-1][0] if len(g) > n-1 else 0
    return [x[a:b] for a, b in zip(at, at[1:])], round(g[n-2][0]/max(rest, 20), 2)
def design(who, what):
    """Makes a new voice from a description, and remembers it in voices.json."""
    V = json.load(open('voices.json')) if os.path.exists('voices.json') else {}; r = post('voices', dict(store=True, voice=dict(model=MODEL, type='prompted', display_name=who, prompted=dict(input=what))))
    V[who] = dict(id=r['id'], input=what); json.dump(V, open('voices.json', 'w'), indent=1)
