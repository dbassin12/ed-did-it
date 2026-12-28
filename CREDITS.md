# Credits

- **Drawings and sound effects** were made for this game, in code.
- **Lettering:** [Andika](https://software.sil.org/andika/) by SIL, made for new readers, and [Lilita One](https://fonts.google.com/specimen/Lilita+One) by Juan Montoreano. Both are under the [SIL Open Font License 1.1](https://openfontlicense.org), and cut down here to the letters the game uses.
- **Ed’s parents** use computer voices made with OpenAI Sound.
- **Mo and Ed** use computer voices made with [Google's Gemini](https://ai.google.dev/gemini-api/docs/speech-generation). Mo is the voice called Iapetus. Ed's voice was made for this game from a description.

## How the voices were made

Mo’s 20 lines for Ed’s Trail were recorded with Google Gemini’s Iapetus voice. The game plays them from `voice/trail.mp3` without contacting Gemini.

For the original narration, every line was recorded once or more, and two speech recognizers, Whisper and Parakeet, listened to every recording. The one that was easiest to understand is in the game.

For the cart, Mo said every word in slow motion. The recordings are played just as they were spoken, and the game only knows where each sound starts and ends. Held sounds like "mmm" were cut out of those words, and quick ones like "t" out of words said at a normal speed.

The scripts are in [tools/voice](tools/voice/README.md). `voice/index.json` says where each clip starts and how long it is, and for the slow words, where each sound begins and ends.
