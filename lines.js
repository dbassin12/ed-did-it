// Everything Mo says that isn't a letter, a word or a page of the book. The recordings in voice/ are made from these words (see CREDITS.md),
// so changing a line here means recording it again. A line that ends in "…" is finished by another recording: a letter's sound, its name, or a word.

/** The one place his name is. A line called hi-name is used when there is a name, and hi when there isn't. */
export const NAME = 'Joey';

export const LINES = {
  // the egg
  'hi-name': `Hi ${NAME}! It’s me, Mo!`, hi: 'Hi there! It’s me, Mo!',
  found: 'Look what I dug up. It’s an egg!', 'egg-1': 'Tap the egg!', 'egg-2': 'It’s moving! Tap it again!', 'egg-3': 'One more tap!',
  baby: 'It’s a baby dinosaur! His name is Ed.', only: 'Ed can only say one word.', cant: 'Ed can’t read. But you can help him!', deal: 'You read a word, and Ed does it!', first: 'Let’s read his name.',
  // coming back
  'back-name': `Hi ${NAME}! Ed is so happy to see you!`, back: 'Hello! Ed is so happy to see you!', wake: 'Shhh! Ed is asleep. Tap him to wake him up!', go: 'Let’s read some words for Ed!',
  // sliding the cart
  watch: 'Watch me read. I say the sounds, and I don’t stop.', yours: 'Now you! Slide my cart, and say the sounds with me.', slide: 'Slide the cart!', loud: 'Say the sounds out loud with me!', keep: 'Keep going!',
  own: 'You read this one! Then tap the picture.', own2: 'This one is all yours. What does it say?', help: 'If it’s tricky, slide the cart.',
  // which picture
  'what-1': 'What’s the word?', 'what-2': 'What did you read?', 'what-3': 'Tell Ed! What does it say?', that: 'That one is…', look: 'Look at the letters, and slide the cart again.', pic: 'Tap the picture!',
  // digging for letters
  dig: 'Dig up the letter that says…', which: 'Which letter says…', says: 'That one says…', new: 'I found a letter! Let’s dig it out.', ready: 'You know so many words! I found a brand new letter for you.',
  this: 'This is…', it: 'It says…', trace: 'Dig it with your finger. Start at the green dot!', trace2: 'Follow the dots!', dug: 'You dug it out!',
  // well done
  'yes-1': 'Yes!', 'yes-2': 'You got it!', 'yes-3': 'That’s it!', 'good-1': 'You read it!', 'good-2': 'Good reading!', 'good-3': 'You said the sounds, and you read the word!', 'good-4': 'You read that all by yourself!', 'good-5': 'You kept trying, and you got it!',
  star: 'You know this word! It gets a star.',
  // mole talk
  'talk-1': 'Mole talk! I say a word very slowly, and you guess the word.', 'talk-2': 'Mole talk! Listen.', guess: 'What’s my word?',
  // signs
  sign: 'Which one says…', signsays: 'That one says…',
  // the book
  'page-1': 'You know so many words, you can read Ed’s book!', 'page-2': 'Let’s read Ed’s book!', touch: 'Touch each word and read it.', next: 'Now the next word.', whole: 'Now say it all together!',
  book: 'This is Ed’s book. Tap a picture!',
  // good night
  yawn: 'Ed is so sleepy. Read him one more word!', night: 'Good night, Ed.', today: 'Today you read…', words: 'words!', grown: 'Now read Ed’s book to a grown-up!', 'bye-name': `Bye bye, ${NAME}! See you next time!`, bye: 'Bye bye! See you next time!', more: 'Do you want to read more? Tap orange!',
  // if nobody does anything
  orange: 'Tap orange!',
};
export const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** What each letter turns into once it has been dug out: a thing that starts with its sound (X ends one). */
export const LIKE = { a: 'apple', b: 'ball', c: 'cookie', d: 'donut', e: 'egg', f: 'flower', g: 'goat', h: 'house', i: 'inchworm', j: NAME, k: 'kick', l: 'leg', m: 'Mo', n: 'nose', o: 'octopus', p: 'pan', q: 'quack', r: 'robot', s: 'snake', t: 'tiny arms', u: 'umbrella', v: 'vase', w: 'waves', x: 'box', y: 'yo-yo', z: 'zebra' };
/** What Ed can say. */
export const ED = { hi: 'Ed!', ask: 'Ed?', wow: 'Ed! Ed!', sad: 'Ed.', gab: 'Ed, Ed, Ed, Ed, Ed, Ed, Ed!', sleepy: 'Ed.' };
