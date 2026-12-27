"""Everything baby Ed says, which is always his own name. A squeaky "Ed" easily sounds like "add" or "it", so he says it many times in every mood, in between words that rhyme, and the clearest wins.
ed.py design | ed.py ask take… | ed.py hear me of take… | ed.py keep"""
import glob, json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
import gemini
from clean import SR, level, loud, norm, trim
WHO = 'An adorable little cartoon creature with a high, round, slightly raspy squeak of a voice, like a friendly baby dragon. Cheerful, goofy and lovable. General American accent.'
STYLE = 'A tiny baby dinosaur in a cartoon, with a high, small, squeaky, sweet little voice. He says one short word, clearly and easy to understand, and no other sound: no laughing, no gasping. '
MOOD = dict(hi='He is happy and proud.', ask='He is curious, and goes up at the end.', wow='He is amazed and thrilled.', sad='He is sad and disappointed, and goes down.', sleepy='He is sleepy and soft, slowly drifting off.')
def texts(mood):                                                                       # with a full stop: "Ed!" makes him shout, and then it sounds like "add"
    end = '?' if mood == 'ask' else '.'; return [t+end for t in ('Ed', 'Ed', 'Bed. <short pause> Ed', 'Ed', 'Ed', 'Red. <short pause> Ed', 'Ed', 'Ed', 'Bed. <short pause> Ed', 'Ed')]
def parts(mood): T = texts(mood); return [(t+(gemini.PAUSE if i < len(T)-1 else ''), STYLE+MOOD[mood]) for i, t in enumerate(T)]
def bursts(x, drop=30, join=.05):
    """Where he makes a sound: [(start, end)] in samples."""
    r = loud(x); on = r > r.max()*10**(-drop/20); out = []; i = 0
    while i < len(on):
        j = i
        while j < len(on) and on[j]: j += 1
        if j > i:
            if out and (i-out[-1][1])*.005 < join: out[-1][1] = j
            else: out.append([i, j])
        i = max(j, i+1)
    return [(a*120, b*120) for a, b in out if (b-a)*.005 > .08]
mode, A = sys.argv[1], sys.argv[2:]
if mode == 'design': gemini.design('ed', WHO)
if mode == 'ask':
    def one(j):
        try: x = gemini.record(parts(j[0]), 'ed', j[1]); return *j, f'{len(x)/SR:.1f} s, pauses {gemini.apart(x, len(texts(j[0])))[1]}'
        except Exception as e: return *j, str(e)[:300]
    with ThreadPoolExecutor(6) as p:
        for r in p.map(one, [(m, int(n)) for n in A if n.isdigit() for m in MOOD if len(A) == sum(a.isdigit() for a in A) or m in A]): print(*r, flush=True)
if mode == 'hear':
    import flat, hear, judge
    gemini.LISTEN = True; os.makedirs('ed', exist_ok=True); me, of = int(A[0]), int(A[1])
    for m, n in [(m, int(n)) for n in A[2:] for m in MOOD][me::of]:
        try: x = gemini.record(parts(m), 'ed', n)
        except FileNotFoundError: continue
        pieces = [x[max(0, a-1200):b+2400] for a, b in bursts(x, join=.2)]                             # "Bed" and "Red" are in there too, but they never win
        for i, p in enumerate(pieces):
            y = trim(p); id = f'{m}.{n}.{i}'; B = [y] if .12 < len(y)/SR < 1.6 else []
            if not B: continue
            H = [judge.Ear(b).choose('ed add id bed red fed aid head it at eh'.split()) for b in B]; good = float(np.mean([r['ed']*min(1, .4+total) for r, total in H])); good = .4*good+(.3*sum(' '.join(norm(hear.hear(q(), y))) in ('ed', 'edd', 'ɛd') for q in (hear.parakeet, hear.whisper)) if good > .004 else 0); f = flat.tune(y, 130, 800)[1]; f = f[f > 0]; q = max(1, len(f)//4)
            j = dict(id=id, mood=m, good=round(good, 3), times=len(B), long=round(len(y)/SR, 2), hz=round(float(np.median(f))) if len(f) else 0, rise=round(float(12*np.log2(np.median(f[-q:])/np.median(f[:q]))), 1) if len(f) > 7 else 0); sf.write(f'ed/{id}.wav', y, SR); json.dump(j, open(f'ed/{id}.json', 'w')); print(json.dumps(j), flush=True)
if mode == 'keep':
    J = [json.load(open(f)) for f in glob.glob('ed/*.json')]; os.makedirs('rec', exist_ok=True); used = set()
    def best(moods, want=lambda j: 0):
        j = max((j for j in J if j['mood'] in moods and j['id'] not in used), key=lambda j: j['good']+want(j)); used.add(j['id']); return j
    def put(id, *L): x = np.concatenate(sum([[np.zeros(int((.03, .16, .05)[n % 3]*SR)), level(sf.read(f"ed/{j['id']}.wav")[0])] for n, j in enumerate(L)], [])[1:]); sf.write(f'rec/ed-{id}.wav', level(x), SR); json.dump(dict(id='ed-'+id, takes=L), open(f'rec/ed-{id}.json', 'w')); print('ed-'+id, f'{len(x)/SR:.2f} s', [(j['id'], j['good'], j['hz'], j['rise']) for j in L])
    put('hi', best(['hi'])); put('ask', best(['ask'], lambda j: .15 if j['rise'] > 1 else 0)); put('sad', best(['sad'], lambda j: .15 if j['rise'] < 0 else 0)); put('sleepy', best(['sleepy', 'sad'], lambda j: (.1 if j['rise'] < 0 else 0)+(.1 if j['mood'] == 'sleepy' else 0)-(.2 if j['hz'] > 300 else 0))); put('wow', best(['wow']), best(['wow', 'hi']))
    put('gab', *[best(m) for m in (['hi'], ['wow'], ['ask'], ['hi', 'wow'], ['wow', 'hi'], ['sad'], ['ask'], ['hi', 'wow'])])                    # a whole story: eight of them in a row
