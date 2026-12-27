# Credits

- **Drawings and sound effects** were made for this game, in code.
- **Lettering:** [Andika](https://software.sil.org/andika/) by SIL, made for new readers, and [Lilita One](https://fonts.google.com/specimen/Lilita+One) by Juan Montoreano. Both are under the [SIL Open Font License 1.1](https://openfontlicense.org), and cut down here to the letters the game uses.
- **Voices** are computer voices, made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache License 2.0). Mo is the voice called af_heart. Ed is two others blended, af_nicole and af_bella, and pitched up.

## How the voices were made

Mo's short e and short i drifted ("bed" came out like "bad," "sit" like "set"), so they were nudged back, and so was the u in "duck." Every recording was then played to two speech recognizers, Whisper and Parakeet, and made again when they misheard it. A few lines still trip up one of the two.

For the cart, each word was recorded once at an even pitch and stretched: every sound that can be held has a loop inside it. The scripts are in [tools/voice](tools/voice/README.md). `voice/index.json` says where each clip starts and how long it is, and for the slow words, where each sound begins, loops and ends.
