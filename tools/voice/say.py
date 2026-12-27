"""Record one word the way it sounds inside a sentence, then cut it out. Alone, this voice blurs short e into short a."""
import numpy as np
from ctl import run, timing, SR
PRE='ðə wˈɜɹd ɪz, '; POST='.'
VOW='ɛæɪɑʌɔuiəoeʊaɜ'; STOPS='bdɡptkʤʧ'
def word(ph, voice='af_heart', speed=.8, hz=None, least=None, pre=PRE, post=POST, gap=10, at=None, mix=None):
    """least: smallest length in steps for (vowels, holdable consonants). hz: pin the pitch of the word."""
    s=pre+ph+post; mix=mix or {}; mx={len(pre)+i:mix[p] for i,p in enumerate(ph) if p in mix}      # mix: {'ɛ':('ɪ',.2)} nudges every short e in the word
    d=timing(s,voice,speed,at,mx).copy(); n0=len(pre)+1; n1=n0+len(ph)
    if least:
        for k,p in enumerate(ph):
            if p in VOW: d[n0+k]=max(d[n0+k],least[0])
            elif p not in STOPS and p not in 'ˈˌː': d[n0+k]=max(d[n0+k],least[1])
    d[n0-1]=max(d[n0-1],gap); d[n1]=max(d[n1],8); c=np.cumsum(d)*.025
    pin=None
    if hz: 
        a0=int(round(c[n0-1]*40*2)) - 6
        pin=lambda f,d: np.where((np.arange(len(f))>=a0)&(f>50),hz,f)
    a,_,f,e=run(s,voice=voice,dur=d,f0=pin,at=at,mix=mx)
    t0=c[n0-1]; base=c[n0-2]                                   # t0: nominal start of the word; base: start of the pause before it
    b=c[n0-1:n1]-t0                                            # nominal sound boundaries, from the word's start
    k=int((t0-.12)*SR); return a.astype(float)[k:], b+.12, f
