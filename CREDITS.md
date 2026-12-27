# Credits

- **Drawings and sound effects** were made for this game, in code.
- **Lettering:** [Andika](https://software.sil.org/andika/) by SIL, made for new readers, and [Lilita One](https://fonts.google.com/specimen/Lilita+One) by Juan Montoreano. Both are under the [SIL Open Font License 1.1](https://openfontlicense.org), and cut down here to the letters the game uses.
- **Voices** are computer voices, made with [Google's Gemini](https://ai.google.dev/gemini-api/docs/speech-generation). Mo is the voice called Iapetus. Ed's voice was made for this game from a description.

## How the voices were made

Every line was recorded once or more, and two speech recognizers, Whisper and Parakeet, listened to every recording. The one that was easiest to understand is in the game.

For the cart, Mo said every word in slow motion. Every sound that can be held has a loop inside it, so the cart can wait on a letter for as long as a finger does. Held sounds like "mmm" were cut out of those words, and quick ones like "t" out of words said at a normal speed.

The scripts are in [tools/voice](tools/voice/README.md). `voice/index.json` says where each clip starts and how long it is, and for the slow words, where each sound begins, loops and ends.
