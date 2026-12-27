"""Makes every slow-motion word. slow.py me of"""
import sys, json, os, soundfile as sf
from stretchw import make, W, SR
me,of=int(sys.argv[1]),int(sys.argv[2]); os.makedirs('slow',exist_ok=True); n=0
for t in list(W)[me::of]:
    if os.path.exists(f'takes/{t}_flat.json'): y,m=make(t); json.dump(m,open(f'slow/{t}.json','w'),ensure_ascii=False); sf.write(f'slow/{t}.wav',y,SR); n+=1
print(n)
