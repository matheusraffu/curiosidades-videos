#!/usr/bin/env python3
"""Stems for "Você caiu numa fake news de 1938" (A Guerra dos Mundos); levels are set by mix.py (well under the voice):
  work/music.wav  a hush and a stab on FAKE NEWS, a light caper for the radio family, a theremin and a low drone for the
                  Martians, a spooky music box for Halloween, a radio fanfare, BREAKING stabs, a heartbeat drone in the dark,
                  a frantic double-time caper for the panic, a stop for "the detail", a sly caper for the investigation, a
                  sad trombone for "almost nobody", a drum roll into FAKE NEWS and a light button at the end.
  work/sfx.wav    whooshes between places, stamps, radio static, the tripod stomps and the heat ray, the pumpkin glint,
                  the BREAKING beeps, a heartbeat, newspapers, a crowd in panic, a record stop, the phone, cash, the comment pop.
Cue times come from the picture (work/timeline.json, written by the page from story.js).
"""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
from lib149 import (kick, rim, ref_whistle, tick, ting, pop, poof, stamp_thunk, paper_rip, page_flip, scribble, gavel, gulp,
                    slide_whistle, impact, gasp, crowd_bed, cheer, glass)

pn = lambda x, p=0.0: pan(x if np.ndim(x) == 1 else np.asarray(x).mean(0), p)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda *p: os.path.join(ROOT, "work", *p)
voice, sr = read_wav(W("voice.wav"))
assert sr == SR
N = voice.shape[1]
DUR = N / SR
TL = json.load(open(W("timeline.json")))
C = TL["cues"]
ST = dict(C["starts"])
norm = lambda x: x / (np.max(np.abs(x)) + 1e-12)
_cache = {}
TREM = lambda t: 1 + 0.2 * np.sin(TAU * 6.2 * t)  # musette beating
def cached(key, fn):
    if key not in _cache: _cache[key] = fn()
    return _cache[key]

# ================================================================================ the caper (swing 4/4, D minor)
BPM = 120.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
SW = 0.64  # swing: the off-beat eighth sits at 64 % of the beat
PROG = ["Dm", "Bb", "Gm", "A7"]
ROOT_ = {"Dm": 38, "Bb": 34, "Gm": 43, "A7": 45, "D": 38, "G": 43}
CH = {"Dm": [62, 65, 69], "Bb": [62, 65, 70], "Gm": [62, 67, 70], "A7": [61, 64, 67, 69], "D": [62, 66, 69], "G": [62, 67, 71]}
WALK = {"Dm": [38, 41, 45, 35], "Bb": [34, 38, 41, 42], "Gm": [43, 46, 38, 44], "A7": [45, 40, 43, 39], "D": [38, 42, 45, 44], "G": [43, 47, 38, 44]}
# vibes tune: (beat, midi, dur in beats) per bar of the progression
TUNE = [[(0, 69, 0.8), (SW, 70, 0.3), (1, 69, 0.8), (2, 74, 0.8), (3, 72, 0.45), (3 + SW, 69, 0.6)],
        [(0, 70, 0.8), (1, 74, 0.8), (2, 77, 1.1), (3, 76, 0.5), (3 + SW, 74, 0.6)],
        [(0, 70, 0.8), (SW, 69, 0.3), (1, 67, 0.8), (2, 70, 0.8), (3, 74, 1.0)],
        [(0, 73, 0.8), (1, 76, 0.8), (2, 79, 0.6), (2 + SW, 77, 0.3), (3, 76, 0.9)]]


def ride(vel, r):
    d = 0.5; t = tt(d)
    y = hp(r.standard_normal(len(t)), 5500) * np.exp(-t / 0.09) + 0.25 * modal(d, [(5200, 1, 0.18), (7400, 0.6, 0.12)], r)
    return y * vel * 0.5


def caper(m, r, t0, t1, anchor, tune=True, drums=True, bass=True, comp=True, gain=1.0, double=False, prog=None):
    """the band from t0 to t1 on a bar grid anchored at `anchor`"""
    prog = prog or PROG
    b0 = int(np.floor((t0 - anchor) / BAR)) - 1
    for b in range(b0, int(np.ceil((t1 - anchor) / BAR)) + 1):
        bt, ch = anchor + b * BAR, prog[b % len(prog)]
        for k in range(4):
            tk = bt + k * BEAT
            if bass:
                for sub in ((0, SW) if double else (0,)):
                    ts = tk + sub * BEAT
                    if t0 - 1e-6 <= ts < t1:
                        note = WALK[ch][k] if sub == 0 else WALK[ch][k] + 7
                        b_ = cached(("pz", note), lambda: pluck(m2f(note), 0.9, rng(note + 3), dur=0.5, bright=0.18, pos=0.22))
                        place(m, pn(b_, 0.05), ts, 0.85 * gain * (0.8 if sub else 1.0))
            if drums and t0 - 1e-6 <= tk < t1:
                place(m, pn(ride(0.55 if k % 2 else 0.42, r), 0.3), tk, 0.6 * gain)
                if tk + SW * BEAT < t1: place(m, pn(ride(0.3, r), 0.3), tk + SW * BEAT, 0.6 * gain)
                if k % 2: place(m, pn(brush(0.55, r, 0.3, swish=True), -0.2), tk, 0.7 * gain)
                if k == 0: place(m, kick(0.45, r), tk, 0.55 * gain)
                if double: place(m, pn(snare(0.25, r, 0.16, snappy=0.6), -0.1), tk + SW * BEAT, 0.5 * gain)
            if comp and k in (1, 3) and t0 - 1e-6 <= tk < t1:  # muted piano-ish comp on 2 and 4
                for n_ in CH[ch]:
                    p_ = cached(("cp", n_), lambda: pluck(m2f(n_), 0.45, rng(n_ + 11), dur=0.22, bright=0.55, pos=0.13))
                    place(m, pn(p_, -0.3), tk + 0.004 * (n_ % 3), 0.32 * gain)
        if tune:
            for bb, note, d in TUNE[b % 4]:
                tn = bt + bb * BEAT
                if t0 - 1e-6 <= tn < t1:
                    v = cached(("vb", note, d), lambda: vibes(m2f(note), 0.55, rng(note), dur=d * BEAT + 0.5, damp=d * BEAT + 0.05))
                    place(m, pn(v, 0.25), tn, 0.5 * gain)


def musette(m, r, t0, t1, anchor, gain=1.0):
    """accordion (detuned reeds with a slow beat) + oom-pah for Paris 1925"""
    prog = ["Dm", "Gm", "A7", "Dm"]
    for b in range(int(np.floor((t0 - anchor) / BAR)) - 1, int(np.ceil((t1 - anchor) / BAR)) + 1):
        bt, ch = anchor + b * BAR, prog[b % 4]
        for k in range(4):
            tk = bt + k * BEAT
            if not (t0 - 1e-6 <= tk < t1): continue
            if k % 2 == 0:
                b_ = cached(("pz", ROOT_[ch] + (7 if k == 2 else 0)), lambda: pluck(m2f(ROOT_[ch] + (7 if k == 2 else 0)), 0.9, rng(5), dur=0.5, bright=0.18, pos=0.22))
                place(m, b_, tk, 0.8 * gain)
            else:
                acc = cached(("acc", ch), lambda: pad([m2f(n) for n in CH[ch]], 0.34, 0.6, rng(17), att=0.02, rel=0.08, warm=2600, detune=14, trem=TREM))
                place(m, acc, tk, 0.6 * gain)
    # the accordion tune over it
    tune = [(0, 74, 0.5), (0.5, 76, 0.5), (1, 77, 1), (2, 76, 0.5), (2.5, 74, 0.5), (3, 73, 1), (4, 74, 1.5), (5.5, 69, 0.5), (6, 70, 1), (7, 69, 1)]
    for bb, note, d in tune:
        tn = anchor + bb * BEAT
        if t0 - 1e-6 <= tn < t1:
            a = pad([m2f(note), m2f(note) * 1.004], d * BEAT + 0.05, 0.55, rng(note), att=0.03, rel=0.1, warm=3000, detune=10, trem=TREM)
            place(m, a, tn, 0.6 * gain)


def chord_pad(m, r, chord, t0, t1, vel=0.4, warm=900, oct_=0, att=0.5):
    place(m, pad([m2f(n + oct_) for n in chord], t1 - t0, vel, r, att=att, rel=0.8, warm=warm, detune=6), t0, 1.0)


def stab(m, r, notes, t, vel=0.9, dur=0.32, cym=True, timp=None):
    for i, n in enumerate(notes):
        place(m, pn(brass(m2f(n), dur, vel, rng(int(n) + 3), kind="stab"), (i - len(notes) / 2) * 0.12), t + 0.004 * i, 0.55)
    if cym: place(m, pn(cymbal(0.55, r, 1.8, 1.0), 0.15), t, 0.5)
    if timp: place(m, timpani(m2f(timp), 0.9, r, 1.6), t, 0.8)


def sad_trombone(m, r, t0):
    for i, (n, d) in enumerate([(55, 0.36), (54, 0.36), (53, 0.36), (52, 1.1)]):
        y = brass(m2f(n), d, 0.75, rng(40 + i), kind="horn", scoop=-30, fall=(-1.5 if i == 3 else 0))
        if i == 3: y *= 1 + 0.25 * np.sin(TAU * 5.5 * np.arange(len(y)) / SR)
        place(m, pn(y, 0.1), t0 + i * 0.4, 0.7)


def theremin(seq, vel=0.45):
    """a wobbly sine with glides: seq = [(midi, dur), ...]"""
    pieces, prev = [], m2f(seq[0][0])
    for mi, d in seq:
        f1, n = m2f(mi), ns(d); t = np.arange(n) / SR
        f = (prev + (f1 - prev) * np.minimum(1, t / 0.14)) * (1 + 0.014 * np.sin(TAU * 6.2 * t))
        ph = np.cumsum(TAU * f / SR)
        env = np.minimum(1, t / 0.09) * np.clip((d - t) / 0.22, 0, 1)
        pieces.append((np.sin(ph) + 0.18 * np.sin(2 * ph)) * env * vel)
        prev = f1
    return np.concatenate(pieces)


def build_music():
    r = rng(1938)
    m = np.zeros((2, N + SR))
    fk = C["fake"]
    # ---- hook: hush, the FAKE NEWS stab, a glint on 1938
    chord_pad(m, r, [50, 53, 57], 0.0, fk + 0.2, vel=0.35, warm=700)
    for t_, n in ((0.22, 45), (0.62, 50)): place(m, pluck(m2f(n), 0.6, rng(n), dur=0.4, bright=0.2), t_, 0.6)
    stab(m, r, [61, 64, 67, 70], fk, 1.0, 0.42, timp=37)
    place(m, glock(m2f(86), 0.6, r, 1.2), C["y1938a"], 0.4)
    chord_pad(m, r, [50, 53, 57], fk + 0.3, ST["radio"], vel=0.25, warm=800)
    # ---- the story everyone tells: the radio family (light caper), PANIC
    caper(m, r, ST["radio"], ST["marcianos"], ST["radio"], drums=False, gain=0.8)
    stab(m, r, [61, 64, 67, 70], C["panico1"], 0.8, 0.36, cym=False, timp=37)
    # ---- the Martians: low drone + theremin
    chord_pad(m, r, [26, 33, 38], ST["marcianos"], ST["domingo"] + 0.3, vel=0.5, warm=420)
    place(m, pn(theremin([(62, 0.5), (65, 0.45), (69, 0.9), (68, 0.7)]), 0.15), ST["marcianos"] + 0.15, 0.7)
    # ---- Sunday, Halloween: a spooky music box
    chord_pad(m, r, [50, 53, 57], ST["domingo"], ST["estudio"], vel=0.26, warm=800)
    for i, n in enumerate([74, 77, 81, 80, 77, 74, 73, 74, 77, 81, 86, 85]):
        t_ = ST["domingo"] + 0.1 + i * 0.36
        if t_ < ST["estudio"]: place(m, pn(musicbox(m2f(n), 0.5, rng(400 + i)), 0.2), t_, 0.5)
    # ---- the studio: a radio fanfare, then a tense pad under "as if it were the news"
    for i, n in enumerate((62, 66, 69, 74)): place(m, pn(brass(m2f(n), 0.25 if i < 3 else 0.7, 0.8, rng(500 + i), kind="horn"), 0.1), ST["estudio"] + 0.1 + i * 0.13, 0.5)
    caper(m, r, ST["estudio"] + 0.8, C["notic"], ST["estudio"] + 0.8, tune=False, drums=False, gain=0.75)
    chord_pad(m, r, [38, 44, 50], C["notic"] - 0.1, ST["plantao"] + 0.1, vel=0.36, warm=700)
    # ---- BREAKING: stabs
    stab(m, r, [62, 65, 69], C["plantao"], 0.8, 0.3, cym=False)
    stab(m, r, [61, 64, 67, 70], C["chegaram"], 1.0, 0.5, timp=37)
    # ---- in the dark: drone + theremin
    chord_pad(m, r, [26, 33, 38], ST["imagina"], ST["jornais"], vel=0.5, warm=380)
    place(m, pn(theremin([(69, 0.6), (68, 0.6), (65, 1.2)], vel=0.32), -0.15), ST["imagina"] + 0.4, 0.6)
    # ---- the papers / the panic: frantic double time
    caper(m, r, ST["jornais"], ST["detalhe"], ST["jornais"], double=True, gain=0.95)
    stab(m, r, [61, 64, 67, 70], C["panico2"], 0.9, 0.4, timp=37)
    # ---- the detail: music stops; a sly figure
    chord_pad(m, r, [50, 53, 57], ST["detalhe"] + 0.15, ST["pesquisa"], vel=0.2, warm=900)
    for i, n in enumerate((69, 72, 76)): place(m, pn(vibes(m2f(n), 0.45, rng(n), 1.0), 0.2), C["detalhe"] + 0.1 + i * 0.08, 0.5)
    # ---- the survey / the result: the sly caper; "almost nobody": sad trombone
    caper(m, r, ST["pesquisa"], ST["confirmada"], ST["pesquisa"], drums=False, gain=0.85)
    sad_trombone(m, r, C["ninguem"] + 0.05)
    # ---- never confirmed: stab
    chord_pad(m, r, [38, 45, 50], ST["confirmada"], ST["exageraram"], vel=0.32, warm=600)
    stab(m, r, [62, 65, 68], C["conf"], 0.8, 0.3, cym=False)
    # ---- why exaggerate: the sly caper with drums; PERIGO: stab
    caper(m, r, ST["exageraram"], ST["ouseja"], ST["exageraram"], gain=0.9)
    stab(m, r, [61, 64, 67, 70], C["perigoso"], 0.85, 0.36, cym=True, timp=37)
    # ---- so: a roll into FAKE NEWS
    chord_pad(m, r, [38, 45, 50], ST["ouseja"], ST["voce"], vel=0.35, warm=600)
    for t_, v in snare_roll(C["seja"], C["noticia"], 0.12, 0.7, r): place(m, pn(snare(v, r, 0.18, snappy=0.8, buzz=True), -0.1), t_, 0.5)
    stab(m, r, [62, 65, 69, 74], C["noticia"], 1.0, 0.5, timp=38)
    # ---- you believed it: a light caper in D major, the button
    caper(m, r, ST["voce"], DUR, ST["voce"], prog=["D", "G", "A7", "D"], drums=False, gain=0.7)
    end = C["comenta"] + 0.15
    for i, n in enumerate((62, 66, 69, 74)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 1.2), 0.2), end + i * 0.06, 0.55)
    place(m, pluck(m2f(38), 0.9, rng(3), dur=0.6, bright=0.2), end, 0.8)
    return fades(m[:, :N], 0.004, 0.25)


# ================================================================================ SFX
def shh(r, d=0.55):
    t = tt(d); nz = r.standard_normal(len(t))
    env = np.clip(t / 0.08, 0, 1) * np.exp(-np.clip(t - 0.25, 0, None) / 0.12)
    return bp(nz, 2400, 7500, 2) * env * 0.5


def whoosh(r, d=0.45, peak=0.4):
    return G.whoosh(d, r, peak=peak)


def kaching(r):
    y = np.zeros(ns(1.3))
    bell = modal(1.1, [(2637, 1, 0.5), (3520, 0.6, 0.4), (5274, 0.3, 0.25)], r)
    i0 = ns(0.12); y[i0:i0 + len(bell)] += bell[: len(y) - i0] * 0.7
    drawer = bp(r.standard_normal(ns(0.25)), 300, 2500, 1) * np.exp(-tt(0.25) / 0.06)
    y[: len(drawer)] += drawer * 0.6
    return y


def typekey(r):
    d = 0.06; t = tt(d)
    return (bp(r.standard_normal(len(t)), 1500, 6000, 1) * np.exp(-t / 0.006) + 0.5 * modal(d, [(900, 1, 0.01), (2300, 0.5, 0.006)], r)) * 0.8


def typebell(r):
    return modal(1.0, [(4186, 1, 0.45), (6300, 0.4, 0.3)], r) * 0.6


def plink(r):
    return modal(0.5, [(1760, 1, 0.12), (3520, 0.4, 0.08)], r) * 0.7


def train_whistle(r, t0, m):
    for i, (f, d) in enumerate([(523, 0.35), (659, 0.6)]):
        y = fife(f, d, 0.7, rng(200 + i)) + fife(f * 1.26, d, 0.5, rng(210 + i))
        place(m, pn(y, 0.2), t0 + i * 0.38, 0.6)


def door_clank(r):
    y = impact(r) * 0.6
    ring = modal(1.4, [(180, 1, 0.6), (410, 0.6, 0.4), (980, 0.4, 0.25), (1600, 0.2, 0.15)], r)
    n = max(len(y), len(ring)); out = np.zeros(n); out[: len(y)] += y; out[: len(ring)] += ring * 0.6
    return out


def snore(r, d=0.9):
    t = tt(d); env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return lp(r.standard_normal(len(t)), 380) * env * (1 + 0.6 * np.sin(TAU * 32 * t)) * 0.5


def shutter(r):
    y = np.zeros(ns(0.12)); a = bp(r.standard_normal(ns(0.02)), 2000, 9000, 1) * np.exp(-tt(0.02) / 0.004)
    y[: len(a)] += a; i1 = ns(0.055); y[i1:i1 + len(a)] += a * 0.7
    return y * 0.8


def static(r, d):
    y = bp(r.standard_normal(ns(d)), 1200, 5000, 1) * 0.12
    for k in range(int(d * 25)):
        i0 = int(r.random() * (ns(d) - 200)); y[i0:i0 + 160] += hp(r.standard_normal(160), 3000) * np.exp(-np.arange(160) / 25) * 0.4
    return y * np.clip(tt(d) / 0.1, 0, 1) * np.clip((d - tt(d)) / 0.2, 0, 1)


def beeps(n=3, f=880):
    y = np.zeros(ns(0.24 * n))
    for i in range(n):
        t = tt(0.12); b = np.sin(TAU * f * t) * np.minimum(1, t / 0.005) * np.minimum(1, (0.12 - t) / 0.01) * 0.5
        y[ns(0.24 * i):ns(0.24 * i) + len(b)] += b
    return y


def heartbeat(r, beats=4, gap=0.85):
    y = np.zeros(ns(gap * beats + 0.5))
    for i in range(beats):
        for dt, v in ((0, 0.8), (0.18, 0.55)):
            k = kick(v, r); i0 = ns(i * gap + dt); y[i0:i0 + len(k)] += k[: len(y) - i0]
    return y


def ring(r, d=1.0):
    t = tt(d)
    return modal(d, [(1300, 1, 0.4), (1950, 0.6, 0.3)], r) * (0.5 + 0.5 * np.sign(np.sin(TAU * 20 * t))) * np.clip((d - t) / 0.1, 0, 1) * 0.6


def build_sfx():
    r = rng(38)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    for k in range(1, len(C["cuts"])):
        if C["sets"][k] != C["sets"][k - 1]: P(whoosh(r, 0.35, 0.2), C["cuts"][k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    # hook
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(whoosh(r, 0.55, 0.5), ST["hookB"] - 0.05, 0.7)
    P(stamp_thunk(r), C["fake"], 0.9); P(ting(r, [86], 0.5), C["y1938a"], 0.35)
    # the radio: static under the family scene, a gasp on PANIC
    P(static(r, ST["marcianos"] - ST["radio"]), ST["radio"], 0.35, 0.3)
    P(gasp(r, 3), C["panico1"] + 0.02, 0.55)
    # the tripod: stomps and the ray
    for i in range(3): P(impact(r) * 0.8, ST["marcianos"] + 0.3 + i * 0.6, 0.45)
    P(slide_whistle(0.5, 1600, 600, r), C["marc1"], 0.3)
    # Halloween: calendar, the pumpkin glint
    P(page_flip(r), C["dom"], 0.5); P(ting(r, [93, 98, 101], 0.5, 0.06), C["hall"], 0.45)
    # the studio: the name pop
    P(pop(r, 1200), C["welles"] - 0.25, 0.45)
    # BREAKING: beeps, the landing hit
    P(beeps(3), C["plantao"] - 0.05, 0.45); P(stamp_thunk(r), C["chegaram"], 0.85); P(impact(r), C["chegaram"] + 0.02, 0.5)
    # in the dark: heartbeat, static
    P(heartbeat(r, 4, 0.75), ST["imagina"] + 0.2, 0.55); P(static(r, ST["jornais"] - ST["imagina"]), ST["imagina"], 0.25, 0.3)
    # the papers, the panic in the street
    P(page_flip(r), C["jornais"] - 0.05, 0.7); P(page_flip(r), C["capa"] + 0.05, 0.6)
    P(crowd_bed(ST["detalhe"] - ST["panico"], r, voices=12), ST["panico"], 0.4); P(stamp_thunk(r), C["panico2"], 0.85)
    for k in range(10): P(G.stroll_step(r, 0.2), ST["panico"] + k * 0.13, 0.25, (k % 2) * 0.6 - 0.3)
    # the detail: a record stop, a glint
    P(slide_whistle(0.3, 900, 200, r), ST["detalhe"] - 0.05, 0.35); P(ting(r, [98, 103], 0.45, 0.06), C["detalhe"] + 0.05, 0.35)
    # the survey: the phone rings, the question
    P(ring(r, 1.0), ST["pesquisa"] + 0.1, 0.4, 0.3); P(ring(r, 0.8), ST["pesquisa"] + 1.6, 0.3, 0.3); P(pop(r, 1500), C["ouvindo"], 0.35)
    # the chart grows; NOT CONFIRMED stamp
    P(slide_whistle(0.6, 500, 1300, r), C["result"] + 0.1, 0.25); P(pop(r, 900), C["ninguem"], 0.4)
    P(page_flip(r), ST["confirmada"] + 0.05, 0.5); P(stamp_thunk(r), C["conf"] - 0.1, 0.85)
    # the editor: name pop, the question; the money flies; PERIGO
    P(pop(r, 1100), ST["exageraram"] + 0.2, 0.45); P(pop(r, 1500), C["exag"] + 0.2, 0.35)
    for i in range(10): P(page_flip(r) * 0.5, C["roub"] - 0.2 + i * 0.16, 0.25, (i % 2) * 0.4 - 0.2)
    P(kaching(r), C["anunc"] + 0.1, 0.5); P(stamp_thunk(r), C["perigoso"], 0.8)
    # the radio is innocent: a check; FAKE NEWS
    P(ting(r, [98, 103], 0.5, 0.06), C["prog"], 0.4); P(stamp_thunk(r), C["noticia"], 0.9)
    # you: a laugh-pop; the comment
    P(pop(r, 900), C["hoje"], 0.4); P(pop(r, 1200), C["sabia"] - 0.3, 0.45); P(pop(r, 900), C["comenta"] - 0.2, 0.4)
    return fades(s[:, :N], 0.002, 0.2)


if __name__ == "__main__":
    import sys
    if "sfx" not in sys.argv[1:]:
        mus = build_music()
        write_wav(W("music.wav"), norm(mus) * 0.9)
        print("music done")
    sfx = build_sfx()
    write_wav(W("sfx.wav"), norm(sfx) * 0.9)
    print(f"stems: {N} samples = {DUR:.3f} s")
