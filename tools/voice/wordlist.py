"""Every word in the game: how it is spoken, and which letters make which sounds. ck, ll, gg... are two letters with one job."""
W={}
def w(ltr,*rows):
    for t,ph,u in rows:
        us=[]; i=0
        for part in u.split():
            g,p=(part.split(':')+[None])[:2] if ':' in part else (part,None); us.append((g,p))
        W[t]=dict(ltr=ltr,ph=ph,u=us)
D=dict(b='b',c='k',d='d',f='f',g='ɡ',h='h',j='ʤ',k='k',l='l',m='m',n='n',p='p',q='kw',r='ɹ',s='s',t='t',v='v',w='w',x='ks',y='j',z='z',a='æ',e='ɛ',i='ɪ',o='ɑ',u='ʌ')
def add(ltr,words):
    for spec in words.split():
        gs=spec.split('.'); t=''.join(gs); us=[]; ph=''
        for g in gs:
            p=D['q'] if g=='qu' else D[g.lower()[0]] if g not in('ck',) else 'k'
            if p in 'æɛɪɑʌ': ph+='ˈ'
            us.append([g,len(ph)-(p in 'æɛɪɑʌ'),len(ph)+len(p)]); ph+=p
        W[t]=dict(ltr=ltr,ph=ph,units=us)
add('h','E.d f.e.d b.e.d d.a.d b.a.d b.a.g b.e.g c.a.b d.a.b e.gg h.a.d a.dd g.a.b')
add('i','b.i.g d.i.g h.i.d b.i.b d.i.d'); add('j','j.i.g'); add('k','k.i.d k.i.ck'); add('l','l.e.g b.e.ll l.i.d f.e.ll')
add('m','m.a.d j.a.m m.i.l.k'); add('n','h.e.n f.a.n c.a.n'); add('o','m.o.m d.o.g l.o.g'); add('p','h.o.p p.o.p f.l.i.p c.a.p')
add('q','qu.a.ck qu.i.ck'); add('r','r.e.d f.r.o.g c.r.a.b r.o.ck'); add('s','s.a.d s.l.e.d s.p.i.n k.i.ss s.o.ck')
add('t','h.a.t c.a.t h.o.t s.i.t j.e.t t.e.n'); add('u','m.u.d h.u.g b.u.s r.u.n j.u.m.p d.u.ck t.r.u.ck s.u.n')
add('v','v.a.n v.e.t'); add('w','w.e.t w.i.g w.i.n s.w.i.m'); add('x','b.o.x f.o.x s.i.x'); add('y','y.e.s y.u.m y.a.k'); add('z','z.i.p b.u.zz')
add('small','a.n.d i.n o.n g.o.t s.a.t r.a.n')
add('extra','u.p n.o.t o.dd c.u.p g.u.m p.u.p t.u.b')      # never heard whole: the letter sounds are cut out of these
W.pop('sock',None)   # SMALL: only used in the book
if __name__=='__main__':
    print(len(W)); print({t:(v['ph'],v['units']) for t,v in W.items() if t in('Ed','egg','bed','quack','box','milk','truck')})
