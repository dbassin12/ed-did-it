"""Packs every recording into a few MP3s, with index.json telling where each one is, and checks them by unpacking again.
pack.py --add NAME puts only the recordings found here into one new file, NAME.mp3, and leaves the others where they are."""
import json, os, subprocess, sys
import lameenc, numpy as np, soundfile as sf
from clean import SR, level
from wordlist import W
OUT = os.environ.get('OUT', '../../voice'); os.makedirs(OUT, exist_ok=True); S = json.load(open('script.json')); ADD = sys.argv[2] if sys.argv[1:2] == ['--add'] else None; GAP = .13; banks = {}; missing = []
def add(bank, id, f, marks=None):
    if not os.path.exists(f): missing.append(id); return
    banks.setdefault(ADD or bank, []).append((id, sf.read(f)[0], marks))
def add_slow(bank, w): f = f'slow/{w}'; add(bank, w, f+'.wav', json.load(open(f+'.json')) if os.path.exists(f+'.json') else [])
def letter(w): return max(['h']+[c for g, _, _ in W[w]['units'] for c in (['q'] if g == 'qu' else g.lower())])                             # the last letter of the alphabet it needs: a child who knows a to h never loads the rest
small = [w for w in W if W[w]['ltr'] == 'small']; words = [w for w in W if W[w]['ltr'] not in ('small', 'extra')]
for k in S['lines']: add('mo', 'l-'+k, f'rec/l-{k}.wav')
for k in S['ed']: add('mo', 'ed-'+k, f'rec/ed-{k}.wav')
for l in 'abcdefghijklmnopqrstuvwxyz':
    for p in ('a', 'snd', 'like'): add('abc', f'{p}-{l}', f'rec/{p}-{l}.wav')
for n in range(len(S['numbers'])): add('abc', f'n-{n}', f'rec/n-{n}.wav')
for w in words+small: add('words', 'w-'+w, f'takes/{w}.wav')
add('words', 'w-a', 'rec/snd-u.wav')
for w in words: add('w-'+letter(w), 's-'+w, f'rec/s-{w}.wav'); add_slow('w-'+letter(w), w)
for k in S['pages']: add('book', 'p-'+k, f'rec/p-{k}.wav')
for w in small: add_slow('book', w)
def tidy(x): i = np.where(np.abs(x) > .006)[0]; return x[max(0, i[0]-int(.03*SR)):i[-1]+int(.07*SR)]
def soft(x, ms=45):
    """A clip that starts at full strength sounds as if it had a little "b" in front ("red" was heard as "bread"), so it gets a soft start."""
    n = int(ms/1000*SR); a, b = int(.006*SR), int(.014*SR)
    if len(x) < 4*n or np.sqrt(np.mean(x[a:b]**2)) < .012: return x
    x = x.copy(); x[:n] *= np.linspace(0, 1, n)**1.5; return x
cuts = {}; slow = {}; total = 0
for name, items in banks.items():
    click = np.sin(np.linspace(0, np.pi, int(.0012*SR)))*.95; head = np.zeros(int(.36*SR)); head[int(.1*SR)-len(click)//2:][:len(click)] = click; parts = [head]; pos = len(head); where = {}                 # the click shows how late a phone's MP3 player is
    for id, x, marks in items:
        if marks is None: x = soft(level(tidy(x)) if id.startswith('w-') and id != 'w-a' else x); cuts[id] = [name, round(pos/SR, 4), round(len(x)/SR, 3)]
        else: x = soft(level(x)); slow[id] = [name, round(pos/SR, 4), round(len(x)/SR, 3), [{q: v if q == 'g' else round(v/SR, 4) for q, v in m.items()} for m in marks]]
        where[id] = pos, x; parts += [x, np.zeros(int(GAP*SR))]; pos += len(x)+int(GAP*SR)
    y = np.concatenate(parts); e = lameenc.Encoder(); e.set_bit_rate(48); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2); raw = bytes(e.encode((np.clip(y, -1, 1)*32767).astype(np.int16).tobytes())+e.flush()); open(f'{OUT}/{name}.mp3', 'wb').write(raw); total += len(raw)
    z = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{OUT}/{name}.mp3', '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32); late = int(np.argmax(np.abs(z[:int(.3*SR)])))-int(.1*SR); worst = 0
    for p, x in where.values():
        q = max(0, int(np.argmax(np.abs(x)))-900); a = x[q:q+1800]; w = z[p+late+q-60:p+late+q+60+len(a)]; worst = max(worst, abs(int(np.argmax(np.correlate(w, a, 'valid')))-60) if len(w) >= len(a)+120 else 0)
    print(f'{name:6s} {len(items):3d} clips {len(y)/SR:6.1f} s {len(raw)/1024:6.0f} KB  late {late/SR*1000:.1f} ms  worst {worst/SR*1000:.1f} ms', flush=True)
if ADD: old = json.load(open(f'{OUT}/index.json')); cuts = {**old['cuts'], **cuts}; slow = {**old['slow'], **slow}
json.dump(dict(cuts=cuts, slow=slow), open(f'{OUT}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
q = lameenc.Encoder(); q.set_bit_rate(32); q.set_in_sample_rate(SR); q.set_channels(1); q.set_quality(2); open(f'{OUT}/quiet.mp3', 'wb').write(bytes(q.encode(np.zeros(SR, np.int16).tobytes())+q.flush()))
print(f'{total/1048576:.2f} MB;', 'added '+' '.join(i[0] for i in banks.get(ADD, [])) if ADD else f'missing {len(missing)} {missing[:40]}')
