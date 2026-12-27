"""Everything Mo says, in which mood, and which lines share one recording. Each group is a list of (id, text, style)."""
import json, random
from gemini import PAUSE
from wordlist import W
S = json.load(open('script.json'))
MO = 'A cheerful cartoon mole talking to one four-year-old: warm, playful and smiling, like a real person and never like an announcer. General American accent. Slow and very clear, every word easy to hear, with a short pause between sentences.'
FRIEND, BYE, GAME = 'Delighted to see a friend.', 'A happy goodbye wave.', 'A fun secret game.'
MOOD = {'wake': 'Hushed and gentle, almost a whisper, because somebody is asleep.', 'night': 'A soft, sleepy, loving good night.', 'yawn': 'Soft and a little sleepy.', 'bye-name': BYE, 'bye': BYE, 'egg-2': 'Surprised and excited.', 'baby': 'Full of wonder.',
        'found': 'Excited to show a treasure.', 'hi-name': FRIEND, 'hi': FRIEND, 'back-name': FRIEND, 'back': FRIEND, 'talk-1': GAME, 'talk-2': GAME}
CHEER, TEACH = 'Proud and delighted, cheering for the child.', 'Kind and patient, like a favorite teacher.'
def mood(k): return MOOD.get(k) or (CHEER if k[:3] in ('yes', 'goo', 'sta', 'dug') else TEACH if k in ('watch', 'yours', 'help', 'look', 'own', 'own2', 'touch', 'next', 'whole', 'trace') else '')
# Letter names, with a second spelling for the second take, and what a recognizer may write for each.
NAMES = dict(a='Ay', b='Bee', c='See', d='Dee', e='Ee', f='Eff', g='Gee', h='Aitch', i='Eye', j='Jay', k='Kay', l='Ell', m='Em', n='En', o='Oh', p='Pea', q='Cue', r='Are', s='Ess', t='Tea', u='You', v='Vee', w='Double-u', x='Ex', y='Why', z='Zee')
HEARD = dict(a='a ay eh', b='b be bee', c='c see sea', d='d dee', e='e ee', f='f ef eff', g='g gee', h='h aitch', i='i eye', j='j jay', k='k kay', l='l el ell', m='m em', n='n en', o='o oh', p='p pea pee', q='q queue cue', r='r are', s='s es ess', t='t tea tee', u='u you', v='v', w='w double', x='x ex', y='y why', z='z zee')
CRISP = 'Natural and crisp, the way it is said in everyday talk, not stretched out. Bright, warm and very clear.'
CARD = f'A friendly American preschool teacher reads one word off a flash card. {CRISP}'
SLOW = ('A reading teacher hums one word on a single long, level musical note, in slow motion. The pitch never moves up or down. Every sound is held long and slides into the next one without any break. The vowel keeps its true short sound the whole time.',
        'Slow motion on one flat, steady pitch, the same from the first sound to the last, like a calm hum that never rises and never falls. A reading teacher says one word this way. Every sound is stretched long and slides into the next one without any break. The vowel keeps its true short sound the whole time.',
        'A reading teacher says one word in slow motion on one calm, level note. Every sound is stretched long and slides into the next one without any break, so a child can hear each sound. The vowel keeps its true short sound the whole time.',
        'A kind reading teacher says one word very slowly for a child who is learning to read. Every sound lasts a moment longer than usual, stays the same the whole time, and glides into the next one without a break. The voice stays level and calm. The vowel keeps its true short sound.')
# Held long, a short vowel slides toward the next lower one: "hid" turns into "head", and "Ed" into "add". From take 4 on, every slow word says what its vowel is like.
VOWEL = {'æ': 'The vowel is the short A of "cat".', 'ɛ': 'The vowel is the short E of "bed", and never the A of "bad".', 'ɪ': 'The vowel is the short I of "sit", and never the E of "set".', 'ɑ': 'The vowel is the short O of "hot".', 'ʌ': 'The vowel is the short U of "cup", and never the O of "cop".'}
def slowly(w, take): return SLOW[take % 4]+(' '+next(VOWEL[p] for p in W[w]['ph'] if p in VOWEL) if take > 3 else '')
def all_lines():
    """(id, text for even takes, text for odd takes, style, kind)"""
    for k, t in S['lines'].items(): yield 'l-'+k, t, t, f'{MO} {mood(k)}'.strip(), 'line'
    for w, t in S['say'].items(): yield 's-'+w, t, t, f'{MO} Watching a funny little friend, and loving it.', 'line'
    for k, t in S['pages'].items(): yield 'p-'+k, t, t, f'{MO} Reading one page of a picture book aloud, slowly, one word after another.', 'line'
    for l, t in S['like'].items(): yield 'like-'+l, *[t.capitalize()+'!']*2, f'A friendly American preschool teacher shows a child a picture and says what it is. {CRISP}', 'short'
    for n, t in enumerate(S['numbers']): yield f'n-{n}', *[t.capitalize()+'.']*2, f'A friendly American preschool teacher says one number. {CRISP}', 'short'
    for l, t in NAMES.items(): yield 'a-'+l, l.upper()+'.', t+'.', f'A friendly American preschool teacher holds up one letter of the alphabet and says its name. {CRISP}', 'name'
def even(L, most):
    n = max(1, -(-len(L)//most)); q, r = divmod(len(L), n); at = [i*q+min(i, r) for i in range(n+1)]; return [L[a:b] for a, b in zip(at, at[1:]) if b > a]
def mixed(L, seed): L = list(L); random.Random(seed).shuffle(L); return L
def lines(take, only=None, slower=''):
    """A line that trails off ("Which letter says…") gets a comma, or the voice makes up a sound to finish it with."""
    L = [(i, t.replace('…', ','), s+slower) for i, t, _, s, k in all_lines() if k == 'line' and (not only or i in only)]; return [g for p in ('l-', 's-', 'p-') for g in even([j for j in L if j[0].startswith(p)], 8)]
def short(take, only=None): return even(mixed([(i, (a, b)[take % 2], s) for i, a, b, s, k in all_lines() if k != 'line' and (not only or i in only)], take+1), 11)
def words(take, only=None): return even([('w-'+w, w.capitalize()+'.!'[take % 2], CARD) for w in mixed([w for w in W if not only or w in only], take+1)], 10)
def slow(take, only=None): return even([('z-'+w, w.capitalize()+'.', slowly(w, take)) for w in mixed([w for w in W if not only or w in only], take+101)], 10)
KIND = dict(lines=lines, short=short, words=words, slow=slow)
def parts(group): return [(t+(PAUSE if i < len(group)-1 else ''), s) for i, (_, t, s) in enumerate(group)]
def wanted(args):
    """'lines:0 slow:2 only=l-hi,l-egg' -> every (kind, take, number, group)"""
    only = next((a[5:].split(',') for a in args if a.startswith('only=')), None); extra = next((' '+a[6:] for a in args if a.startswith('style=')), '')
    for a in args:
        if ':' not in a or '=' in a: continue
        k, take = a.split(':'); groups = KIND[k](int(take), only, *([extra] if k == 'lines' else []))
        yield from ((k, int(take), i, g) for i, g in enumerate(groups))
