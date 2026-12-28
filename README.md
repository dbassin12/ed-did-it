# Ed Did It!

**Play it: https://dbassin12.github.io/ed-did-it/**

**[Ed’s Trail](https://dbassin12.github.io/ed-did-it/?trail)** Tap the folded map on the title screen or word shelf. Hop across lily pads, find a pearl, fill a word train, trace letters with fireflies, deliver mail and share apples at a family picnic. Pick any stop and use the speaker to hear a clue again. Stars for these six adventures stay in this browser, separate from reading progress.

**[Where’s Mommy?](https://dbassin12.github.io/ed-did-it/?family)** Tap the heart on the title screen or word shelf to visit Ed’s family. Tap a parent to hear a greeting, a card to hear the word, or Ed to replay. The orange arrow starts a listening game. The visit leaves lesson progress alone. Reading **dad** in a regular lesson also brings both parents out to say hello.

For a returning reader, use the same phone and browser or Home Screen icon as before. That is where the game keeps the words, letters, stars, and book pages.

A phone and tablet game for a child who knows some letters and is ready to read first words. Mo the Mole digs up an egg. Out comes Ed, a baby dinosaur who can't read. The child reads a word, and Ed does it.

- **Dig.** One letter of the word is missing. It is under one of the stones: "Dig up the letter that says /b/." A brand new letter is dug out of the dirt with a finger, starting anywhere and going any way he likes, and turns into a picture that starts with its sound.
- **Slide.** Mo's cart rolls under the word, and the word is heard as he slides: "beeed." While he keeps moving there is no gap between the sounds, because the gaps are what make reading hard. If he stops on a letter, he hears its sound once.
- **Pick** the picture that goes with the word, and Ed acts it out. There are 76 words, and every one can be sounded out.
- In between: **mole talk**, a listening game with nothing to read, **signs**, where a word is heard and then found in print, and **Ed's book**, 28 one-line stories made only of words the child has already read.
- **Pop the balloons** to build a familiar word one sound at a time. **Feed Ed** the cookie printed with the word Mom says. Both activities also have buttons on the shelf. Those extra turns leave lesson progress alone.
- **Regular lessons** weave short versions of the six adventures between readings. Sometimes Ed offers two picture choices. The parents wave and say hello when tapped. New words keep the full blending lesson. A tricky sound can come back in a different game. Ed usually goes to bed after three word turns and can finish sooner after a difficult stretch.
- Only free play on the map awards map stars. Guided builds in a lesson can help a word advance to independent practice. They cannot award a reading star.

The game starts with the letters a to h. When most of the words are going well, Mo digs up the next letter. A grown-up can switch letters on and off: press and hold **Grown-ups**, at the top of the first screen. The same page has tips, every letter sound to listen to, and Start over, which can be taken back.

There is nothing to sign up for, and there are no ads, no coins and no timers. Progress is saved on the device. When the game runs as a Claude page, it is saved with the owner's Claude account too.

Why it works the way it does: [RESEARCH.md](RESEARCH.md).

## Running it yourself

There is nothing to build. In this folder:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open http://127.0.0.1:8765. To run the tests: `node --test`

| File | What it does |
| --- | --- |
| `app.js` | the title, the egg, home, good night and the page for grown-ups |
| `regular.js` | choose short adventures for lessons and return results to the reading planner |
| `steps.js`, `rail.js`, `dig.js` | the steps of a sitting, Mo's cart, and digging for letters |
| `family.js`, `hello.js` | the parents’ visit and replay controls |
| `brain.js` | decides what comes next and how much help to give |
| `trail.js`, `trail-words.js`, `glow.js` | map, six activities, word choices and map stars |
| `trail-art.js`, `scenery.js` | illustrations for the map and adventures |
| `play.js` | balloon and cookie games and optional shelf practice |
| `words.js` | the words, and the pages of the book |
| `lines.js` | what Mo says, and the child's name |
| `acts.js`, `pages.js` | what Ed does for each word and each page |
| `sound.js` | plays the voices in `voice/` and makes the sound effects |
| `game.js`, `stage.js`, `ed.js`, `art.js`, `letters.js`, `pictures.js`, `move.js` | saving and touch, the scenery, the drawings and how they move |

Changing a word or a line means recording it again. The scripts for that, and how to use them, are in [tools/voice](tools/voice/README.md).
