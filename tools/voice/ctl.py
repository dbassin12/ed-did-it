"""Kokoro with the lid off: choose how long every sound lasts, what the pitch does, how loud it is, and mix one sound into another.
Three small models cut from the big one: timing (text -> durations), tune (durations -> pitch and loudness), voice (all of it -> sound)."""
import os, numpy as np, onnx, onnxruntime as ort
from onnx import helper, TensorProto
SR = 24000; HOP = 600   # one duration step is 600 samples, 25 ms
DUR = '/encoder/Clip_output_0'; F0 = '/encoder/Reshape_output_0'; EN = '/encoder/Reshape_1_output_0'
def build():
    if all(os.path.exists(f'{k}.onnx') for k in ('timing', 'tune', 'voice')): return
    def load():
        """Kokoro, with a second sound that can be mixed into each sound before it is spoken."""
        m = onnx.load('kokoro-v1.0.onnx'); g = m.graph
        g.input.append(helper.make_tensor_value_info('tok2', TensorProto.INT64, [1, None])); g.input.append(helper.make_tensor_value_info('mix', TensorProto.FLOAT, [1, None, 1]))
        for k, n in enumerate([n for n in g.node if n.op_type == 'Gather' and 'tokens' in n.input]):
            out = n.output[0]; at = list(g.node).index(n); n.output[0] = f'mx{k}_a'
            new = [helper.make_node('Gather', [n.input[0], 'tok2'], [f'mx{k}_b'], name=f'mx{k}_g'), helper.make_node('Sub', [f'mx{k}_b', f'mx{k}_a'], [f'mx{k}_d'], name=f'mx{k}_s'),
                   helper.make_node('Mul', [f'mx{k}_d', 'mix'], [f'mx{k}_m'], name=f'mx{k}_m'), helper.make_node('Add', [f'mx{k}_a', f'mx{k}_m'], [out], name=f'mx{k}_p')]
            for j, q in enumerate(new): g.node.insert(at + 1 + j, q)
        return m
    def cut(g, name, newin):
        for n in g.node:
            for i, x in enumerate(n.input):
                if x == name: n.input[i] = newin
        g.input.append(helper.make_tensor_value_info(newin, TensorProto.FLOAT, [1, None]))
    def keep(m, outs, fn):
        g = m.graph
        if outs: del g.output[:]; g.output.extend(helper.make_tensor_value_info(o, TensorProto.FLOAT, None) for o in outs)
        prod = {o: n for n in g.node for o in n.output}; need, seen, used = [o.name for o in g.output], set(), set()
        while need:
            x = need.pop()
            if x in seen: continue
            seen.add(x); n = prod.get(x)
            if n is not None and id(n) not in used: used.add(id(n)); need += [i for i in n.input if i]
        nodes = [n for n in g.node if id(n) in used]; del g.node[:]; g.node.extend(nodes)
        ins = {i for n in nodes for i in n.input}; ini = [i for i in g.initializer if i.name in ins]; del g.initializer[:]; g.initializer.extend(ini)
        keepin = [i for i in g.input if i.name in ins]; del g.input[:]; g.input.extend(keepin); onnx.save(m, fn); print(fn, len(nodes), 'nodes', os.path.getsize(fn) >> 20, 'MB')
    keep(load(), [DUR], 'timing.onnx')
    m = load(); cut(m.graph, DUR, 'dur'); keep(m, [F0, EN], 'tune.onnx')
    m = load(); cut(m.graph, DUR, 'dur'); cut(m.graph, F0, 'f0'); cut(m.graph, EN, 'en'); keep(m, None, 'voice.onnx')
build()
_o = ort.SessionOptions(); _o.log_severity_level = 3; _o.intra_op_num_threads = int(os.environ.get('TH', '4'))
S = {k: ort.InferenceSession(f'{k}.onnx', _o, providers=['CPUExecutionProvider']) for k in ('timing', 'tune', 'voice')}
IN = {k: {i.name for i in s.get_inputs()} for k, s in S.items()}
_V = np.load('voices-v1.0.bin')
class Voices(dict):
    """'af_heart', or a blend such as 'af_heart:.5+af_kore:.5'."""
    def __missing__(self, k):
        self[k] = _V[k] if '+' not in k else sum(float(w) * _V[n] for n, w in (p.split(':') for p in k.split('+'))); return self[k]
V = Voices()
from kokoro_onnx.tokenizer import Tokenizer
T = Tokenizer()
def toks(ph): return T.tokenize(ph)
def feed_for(ph, voice, speed, at, mix):
    t = toks(ph); assert len(t) == len(ph), (ph, len(t), len(ph)); ids = np.array([[0, *t, 0]], np.int64)
    t2 = np.array(ids); mx = np.zeros((1, ids.shape[1], 1), np.float32)          # mix: {place in ph: (other sound, how much)}
    for i, (q, w) in (mix or {}).items(): t2[0, i + 1] = toks(q)[0]; mx[0, i + 1, 0] = w
    return {'tokens': ids, 'style': V[voice][at if at is not None else len(t)].reshape(1, 256).astype(np.float32), 'speed': np.array([speed], np.float32), 'tok2': t2, 'mix': mx}
go = lambda k, f: S[k].run(None, {a: b for a, b in f.items() if a in IN[k]})
def timing(ph, voice='af_heart', speed=1.0, at=None, mix=None):
    """How many 25 ms steps each sound gets, with the silence at both ends."""
    return go('timing', feed_for(ph, voice, speed, at, mix))[0].reshape(-1)
def run(ph, voice='af_heart', speed=1.0, dur=None, f0=None, en=None, at=None, mix=None):
    """Returns audio, durations (steps), pitch and energy (two values per step). f0/en may be functions of the model's own curve."""
    feed = feed_for(ph, voice, speed, at, mix); dur = np.array(timing(ph, voice, speed, at, mix) if dur is None else dur, np.float32); assert len(dur) == len(ph) + 2, (len(dur), len(ph) + 2)
    feed['dur'] = dur[None]; f, e = (x.reshape(-1) for x in go('tune', feed)); n = int(dur.sum()) * 2; f = f[:n]; e = e[:n]
    if f0 is not None: f = np.asarray(f0(f, dur) if callable(f0) else np.full(n, f0), np.float32)
    if en is not None: e = np.asarray(en(e, dur) if callable(en) else np.full(n, en), np.float32)
    a, = go('voice', {**feed, 'f0': f[None], 'en': e[None]}); return a.reshape(-1), dur, f, e
