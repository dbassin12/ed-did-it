# How the voices were made

These scripts made everything in `voice/`. They are kept here so a line or a word can be recorded again in the same voices. The game itself doesn't need them.

Mo is Iapetus, one of the voices of Google's Gemini. Ed's voice was made with Gemini from a description, which is in `ed.py`.

## Set up

You need a Google key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Keep it out of this folder:

```sh
export GEMINI_API_KEY=…
```

Two speech recognizers listen to every recording. They go into this folder and take about 1.5 GB. Git ignores them.

```sh
pip install requests numpy scipy soundfile praat-parselmouth lameenc onnxruntime sherpa-onnx==2.0.4
mkdir asr && cd asr
for m in sherpa-onnx-whisper-small.en sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8; do
  curl -LO https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$m.tar.bz2 && tar xf $m.tar.bz2
done
```

## Record something again

Change the text in `lines.js` or `words.js` first. Then, in this folder:

```sh
node script.mjs                                  # lists everything there is to say

python ask.py lines:0 only=s-dog,l-wake          # lines: l- is what Mo says, s- what he says about a word, p- a page of the book
python cut.py 0 1 lines:0 only=s-dog,l-wake      # one file for each line
python lines.py 0 1 s-dog,l-wake                 # keeps the take that is easiest to understand

python ask.py words:0 words:1 slow:1 slow:2 only=dog     # a word by itself, and in slow motion
python cut.py 0 1 words:0 words:1 slow:1 slow:2 only=dog
python words.py 0 1 dog
python align.py w z                              # finds where each of its sounds starts
python slow.py 0 1 dog

python pack.py --add new1                        # puts what was made here into voice/new1.mp3 and updates voice/index.json
```

Then run `node --test` in the main folder.

- The number after the colon is the take. If a line says `MISS`, ask for the next take, and the better one is kept.
- Use a new name for each `--add`. Without `--add`, `pack.py` makes all of `voice/` again, which needs every recording. The original WAV files are too big to keep here.
- A new word also needs a line in `wordlist.py` and one in `rivals.py`.
- `0 1` does all the work in one go. `0 4`, `1 4`, `2 4` and `3 4` split it over four windows.
- Google allows 10 recordings a minute and 100 a day for each model. That is why one recording holds about ten lines.
- `MODEL=gemini-3.8-flash-lite-tts` uses Google's smaller model, which has the same voices and its own 100 a day. Some of the slow words and of Ed's come from it.
- Always listen to a line that ends in "…". The voice likes to add a letter sound of its own, and `lines.py` cuts it off.

## What is what

| File | What it does |
| --- | --- |
| `says.py` | everything Mo says, in which mood, and which lines are recorded together |
| `gemini.py`, `ask.py`, `cut.py` | ask Google for a recording, keep it, and cut it into lines |
| `lines.py`, `words.py` | have every take listened to, and keep the best one |
| `align.py`, `vowel.py`, `sounds-w.npz`, `sounds-z.npz`, `vowels.npz` | what each sound is like in this voice, and where it starts in every word |
| `slow.py`, `hold.py`, `flat.py` | slow-motion words: the best take of each, just as it was spoken, and where every sound starts and ends |
| `sounds.py`, `ed.py` | the letter sounds, and everything Ed says |
| `hear.py`, `judge.py`, `rivals.py`, `clean.py` | two speech recognizers, a forced choice between words that sound alike, and trimming and loudness |
| `pack.py`, `verify.py` | the MP3s and their index, and a last listen to every clip |
