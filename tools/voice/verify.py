"""Cuts every clip out of the packed MP3s the way the game does, and has a recognizer listen. verify.py me of"""
import json, os, subprocess, sys
import numpy as np
import hear
from clean import SR, norm
me, of = int(sys.argv[1]), int(sys.argv[2]); V = os.environ.get('OUT', '../../voice')+'/'; ix = json.load(open(V+'index.json')); S = json.load(open('script.json')); P = hear.parakeet(); banks = {}
def bank(n):
    if n not in banks: x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', V+n+'.mp3', '-f', 'f32le', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32); banks[n] = x, int(np.argmax(np.abs(x[:int(.3*SR)])))/SR-.1
    return banks[n]
want = {'l-'+k: t for k, t in S['lines'].items()} | {'s-'+k: t for k, t in S['say'].items()} | {'p-'+k: t for k, t in S['pages'].items()} | {'w-'+k: k for k in S['words']} | {'like-'+k: t for k, t in S['like'].items()} | {f'n-{i}': t for i, t in enumerate(S['numbers'])}
n = right = 0; rest = []
for i in sorted(ix['cuts'], key=lambda i: (ix['cuts'][i][0], i))[me::of]:
    b, s, d = ix['cuts'][i]; x, late = bank(b); y = x[int((s+late)*SR):int((s+late+d)*SR)]
    if len(y) < 100 or np.abs(y).max() < .05 or abs(len(y)/SR-d) > .02: print('SILENT OR CUT OFF', i)
    if i not in want: rest.append(i); continue
    h = hear.hear(P, y); n += 1; ok = norm(want[i]) == norm(h); right += ok
    if not ok: print(f'{i:14s} want: {want[i]} | heard: {h}', flush=True)
print('checked', n, 'exactly right', right, '| no text to compare:', ' '.join(rest), flush=True)
