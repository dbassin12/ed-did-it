// The words Joey reads and the pages of Ed's book. Every word can be sounded out with the letters it is made of: there are no trick words.
// Dots cut a word into sounds, so "b.e.ll" has three: the two Ls make one sound together.

const word = (cut, say, more = {}) => { const units = cut.split('.'); return [units.join(''), { units, say, ...more }]; };
/** `say` is what Mo says while Ed does it. `it` marks a picture of a thing, not of Ed doing something. `talk` marks good words for Mole Talk. */
export const WORDS = Object.fromEntries([
  // with a b c d e f g h, in the order they are taught: from one word to the next, mostly one letter changes
  word('E.d', 'Ed! That is his name.'),
  word('f.e.d', 'You fed Ed! Munch, munch, munch!'),
  word('b.e.d', 'Ed is in bed. Look! The word bed looks like a bed!', { it: 1, talk: 1 }),
  word('b.a.d', 'That sock smells bad! Stinky, stinky!'),
  word('d.a.d', 'It’s Dad! Big, big Dad!', { talk: 1 }),
  word('b.a.g', 'Ed is in the bag! Hop, hop, hop!', { it: 1, talk: 1 }),
  word('h.a.d', 'Ed had a cake. Gulp! All gone!'),
  word('c.a.b', 'Ed is in a cab! Beep, beep!', { it: 1, talk: 1 }),
  word('e.gg', 'An egg! Who is in there? A baby chick!', { it: 1 }),
  word('b.e.g', 'Ed can beg. Please, please, please!'),
  word('d.a.b', 'Dab, Ed, dab!'),
  word('a.dd', 'Add a block. Add one more. Oh no!'),
  word('g.a.b', 'Gab means talk, talk, talk!'),
  word('b.i.g', 'Ed is big! Stomp, stomp, stomp!'), word('d.i.g', 'Dig, Ed, dig! He found a bone!'), word('h.i.d', 'Ed hid! Where is Ed? There he is!'),
  word('b.i.b', 'Ed has a bib. Splat! Good thing he has a bib!', { it: 1 }), word('d.i.d', 'Ed did it! Good job, Ed!'),
  word('j.i.g', 'Ed can do a jig! Dance, dance, dance!'),
  word('k.i.d', 'Hello, kid! High five!', { it: 1 }), word('k.i.ck', 'Kick! It’s in the goal!'),
  word('l.e.g', 'Look at that leg! Shake, shake, shake!'), word('b.e.ll', 'Ring the bell! Ding, dong!', { it: 1, talk: 1 }), word('l.i.d', 'Lift the lid. Surprise!', { it: 1 }), word('f.e.ll', 'Oh no! Ed fell! He’s okay.'),
  word('m.a.d', 'Ed is so mad! Now he takes a big breath.'), word('j.a.m', 'Yum, jam! It’s all over Ed!', { it: 1, talk: 1 }), word('m.i.l.k', 'Ed drinks his milk. Look at his mustache!', { it: 1 }),
  word('h.e.n', 'Hello, hen! Cluck, cluck! She has an egg.', { it: 1, talk: 1 }), word('f.a.n', 'Turn on the fan! Hold on, Ed!', { it: 1, talk: 1 }), word('c.a.n', 'What is in the can? A silly worm!', { it: 1, talk: 1 }),
  word('m.o.m', 'It’s Mom! Ed gets a big kiss.', { talk: 1 }), word('d.o.g', 'Hello, dog! Woof, woof!', { it: 1, talk: 1 }), word('l.o.g', 'Ed is on a log. Roll, roll, roll!', { it: 1, talk: 1 }),
  word('h.o.p', 'Hop, Ed, hop!'), word('p.o.p', 'Pop goes the balloon!'), word('f.l.i.p', 'Flip the pancake! It’s on his head!'), word('c.a.p', 'Ed has a red cap. Looking good!', { it: 1 }),
  word('qu.a.ck', 'The duck can quack. Can Ed quack? No!'), word('qu.i.ck', 'Quick, Ed, quick! Zoom!'),
  word('r.e.d', 'Ed is red! Red, red, red!'), word('f.r.o.g', 'Hop, hop! The frog is on Ed!', { it: 1 }), word('c.r.a.b', 'Watch out for the crab! Snap, snap!', { it: 1 }), word('r.o.ck', 'That is a big rock. Push, Ed, push!', { it: 1, talk: 1 }),
  word('s.a.d', 'Ed is sad. Mo gives him a hug.'), word('s.l.e.d', 'Down the hill on a sled!', { it: 1 }), word('s.p.i.n', 'Spin, Ed, spin! Now he is dizzy!'), word('k.i.ss', 'Ed blows you a kiss!'),
  word('h.a.t', 'Ed has a tall hat!', { it: 1, talk: 1 }), word('c.a.t', 'Hello, cat! Meow!', { it: 1, talk: 1 }), word('h.o.t', 'That pepper is hot, hot, hot!'), word('s.i.t', 'Sit, Ed! Squeak!'), word('j.e.t', 'Ed is in a jet! Up, up, up!', { it: 1, talk: 1 }), word('t.e.n', 'Ten bugs! Can you count them?', { it: 1 }),
  word('m.u.d', 'Splat! Ed is in the mud!', { it: 1, talk: 1 }), word('h.u.g', 'Ed gives Mo a big hug!'), word('b.u.s', 'Here comes the bus! Hop on, Ed!', { it: 1, talk: 1 }), word('r.u.n', 'Run, Ed, run!'), word('j.u.m.p', 'Jump, Ed, jump! So high!'),
  word('d.u.ck', 'It’s a duck! Quack, quack!', { it: 1, talk: 1 }), word('t.r.u.ck', 'The truck dumps the dirt!', { it: 1 }), word('s.u.n', 'Good morning, sun! So warm!', { it: 1, talk: 1 }),
  word('v.a.n', 'Ed is in the van. Let’s go!', { it: 1, talk: 1 }), word('v.e.t', 'The vet helps Ed. All better!'),
  word('w.e.t', 'Drip, drop! Ed is all wet!'), word('w.i.g', 'Ed has a silly wig!', { it: 1 }), word('w.i.n', 'You win! This cup is for you!'), word('s.w.i.m', 'Swim, Ed, swim! Hello, fish!'),
  word('b.o.x', 'Who is in the box? It’s Ed!', { it: 1, talk: 1 }), word('f.o.x', 'Hello, fox! What a fluffy tail!', { it: 1, talk: 1 }), word('s.i.x', 'Six cookies! All for Ed!', { it: 1 }),
  word('y.e.s', 'Yes, yes, yes! Ed nods his head!'), word('y.u.m', 'Yum, yum! Ice cream!'), word('y.a.k', 'Hello, yak! So much hair!', { it: 1 }),
  word('z.i.p', 'Zip up the coat! Oh! Too far!'), word('b.u.zz', 'Buzz, buzz! A bee is on his nose!'),
]);
/** Small words that are only used in the book. */
export const SMALL = Object.fromEntries([word('a'), word('a.n.d'), word('i.n'), word('o.n'), word('g.o.t'), word('s.a.t'), word('r.a.n')]);
export const ORDER = Object.keys(WORDS);

export const ALPHABET = [...'abcdefghijklmnopqrstuvwxyz'];
/** The letters in a word. A Q never goes anywhere without its U, so the U in quack doesn't count. */
export const lettersIn = (w) => { const units = (WORDS[w] ?? SMALL[w]).units, all = units.flatMap((u) => (u === 'qu' ? ['q'] : [...u.toLowerCase()])); return [...new Set(all)]; };
/** The letter a sound button shows and says: the L of "ll", the K sound of "ck". */
export const soundOf = (unit) => (unit === 'ck' ? 'k' : unit[0].toLowerCase());

/** Pages of Ed's book. `do` is what happens: see acts.js. */
export const PAGES = [
  ['Ed had a bag.', 'p-bag'], ['Dad fed Ed.', 'p-dadfeeds'], ['Ed fed Dad.', 'p-edfeeds'], ['A bad egg!', 'p-badegg'], ['Dad had a cab.', 'p-dadcab'], ['A bad bed!', 'p-badbed'],
  ['Ed did dig.', 'p-dig'], ['Big Dad hid.', 'p-dadhid'],
  ['Dad did a jig.', 'p-dadjig'], ['A kid fed Ed.', 'p-kidfeeds'], ['Big Dad fell!', 'p-dadfell'],
  ['Ed had jam and milk.', 'p-jam'], ['Can a hen dig?', 'p-hendig'],
  ['Mom and Dad jig.', 'p-parentsjig'], ['A dog on a log.', 'p-doglog'], ['Hop, flip, and pop!', 'p-hopflip'],
  ['A quick crab ran.', 'p-crabran'], ['A frog in a cap.', 'p-frogcap'], ['A sad hen fed Ed.', 'p-henfeeds'],
  ['A cat sat on Ed!', 'p-catsat'], ['Mom got a hat.', 'p-momhat'], ['Dad in mud!', 'p-dadmud'], ['Run, duck, run!', 'p-duckrun'],
  ['A big red van.', 'p-redvan'], ['Mom got wet!', 'p-momwet'], ['A fox in a box!', 'p-foxbox'], ['Yes! Ed can swim!', 'p-swim'], ['Buzz! Run, Ed, run!', 'p-beerun'],
].map(([text, act]) => ({ id: act.slice(2), text, act, words: text.split(' ').map((w) => ({ show: w, id: idOf(w) })) }));
/** 'Dad,' -> 'dad', but Ed stays Ed. */
function idOf(shown) { const w = shown.replace(/[^A-Za-z]/g, ''), low = w.toLowerCase(); return low === 'ed' ? 'Ed' : low; }
export const lettersOn = (page) => [...new Set(page.words.flatMap((w) => lettersIn(w.id)))];
