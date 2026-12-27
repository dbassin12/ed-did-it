# How the voices were made

These scripts made everything in `voice/`. They are kept here so a line or a word can be recorded again in the same voices. The game itself doesn't need them.

## Set up

The speech models go into this folder and take about 3 GB. Git ignores them.

```sh
pip install kokoro-onnx==0.7.0 onnx==1.24.0 sherpa-onnx==2.0.4 scipy soundfile lameenc
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
mkdir asr && cd asr
for m in sherpa-onnx-whisper-small.en sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8; do
  curl -LO https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$m.tar.bz2 && tar xf $m.tar.bz2
done
```

## Record something again

Change the text in `lines.js` or `words.js` first. Then, in this folder:

```sh
node script.mjs                  # lists everything there is to say
python rec.py 0 1 s-dog,l-wake   # lines: l- is what Mo says, s- what he says about a word, p- a page of the book
python takes.py 0 1 dog          # a word by itself, and evenly pitched for the cart
python slow.py 0 1               # the slow-motion version of every word in takes/
python pack.py --add new1        # puts what was made here into voice/new1.mp3 and updates voice/index.json
```

Use a new name for each `--add`. A new word also needs a line in `wordlist.py`. Then run `node --test` in the main folder. Without `--add`, `pack.py` makes all of `voice/` again, which needs every recording. The original WAV files are too big to keep here.

## What is what

| File | What it does |
| --- | --- |
| `ctl.py` | takes Kokoro apart, so the length, pitch and mix of every sound can be set |
| `lib.py`, `say.py` | whole lines, and single words cut out of a sentence |
| `rec.py`, `takes.py`, `sounds.py` | lines, words, and the letters, numbers and Ed |
| `stretch.py`, `stretchw.py`, `slow.py` | slow-motion words, with a loop inside each sound that can be held |
| `hear.py`, `judge.py`, `vowel.py` | two speech recognizers, a forced choice between look-alike words, and a check on short e, a and i |
| `pack.py`, `verify.py` | the MP3s and their index, and a last listen to every clip |
