"""Asks Google for recordings: ask.py lines:0 short:0 words:0 words:1 slow:0 [only=l-hi,l-egg]
The number is the take. Asking again for a take that is already in raw/ costs nothing."""
import os, sys, time
from concurrent.futures import ThreadPoolExecutor
import gemini, says
WHO = os.environ.get('WHO', 'Iapetus'); J = list(says.wanted(sys.argv[1:])); t0 = time.time(); full = False; print(len(J), 'recordings', flush=True)
def one(j):
    global full; k, take, i, g = j
    if full: return 'skipped'
    try: x = gemini.record(says.parts(g), WHO, take); print(k, take, i, f'{len(g)} lines, {len(x)/24000:.1f} s, at {time.time()-t0:.0f} s', flush=True); return 'ok'
    except gemini.Full as e: full = True; print('THE DAY IS FULL', str(e)[:200], flush=True); return 'full'
    except Exception as e: print(k, take, i, 'FAILED', str(e)[:300], flush=True); return 'failed'
with ThreadPoolExecutor(8) as p: r = list(p.map(one, J))
print({q: r.count(q) for q in set(r)}, f'done in {time.time()-t0:.0f} s')
