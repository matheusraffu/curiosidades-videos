#!/usr/bin/env python3
"""Stems for "Esse preso não tá dormindo" (the 1962 Alcatraz escape; stems only, levels are set by mix.py):
  work/music.wav  a hush with tiptoes for the hook, a dark sea drone for the island, the sneaky caper (D minor) for the
                  digging and the heads, a suspense pad for the night round, the escape caper with drums from June 11 to
                  the raft, a stab on FUGIRAM, a mystery drone for "never found", a music box for the 2013 letter and a
                  button on the question.
  work/sfx.wav    a fake snore, the torch click, stamps, waves and wind, scraping, a drill, pops for the recipe, a guard's
                  boots, the vent grille, a poof, running steps, paddles, the morning bell and keys, a gasp, a siren, pages,
                  the envelope, a pen, clock ticks.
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
                    slide_whistle, impact, gasp, crowd_bed, cheer, glass, popper)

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


def build_music():
    r = rng(1962)
    m = np.zeros((2, N + SR))
    mt = C["mentira"]
    # ---- hook: hush + tiptoes; MENTIRA: a stab
    chord_pad(m, r, [50, 53, 57], 0.0, mt + 0.2, vel=0.35, warm=700)
    for t_, n in ((0.22, 45), (0.62, 50), (1.4, 45), (1.8, 48), (2.6, 45), (3.0, 52)): place(m, pluck(m2f(n), 0.6, rng(n), dur=0.4, bright=0.2), t_, 0.6)
    stab(m, r, [62, 65, 69, 74], mt, 1.0, 0.42, timp=38)
    # ---- the island at night: a low drone; "ninguém escapava": a low stab
    chord_pad(m, r, [26, 33, 38], ST["ilha"], ST["cavando"], vel=0.45, warm=420)
    stab(m, r, [50, 53, 57, 61], C["ninguem"], 0.7, 0.4, cym=False, timp=38)
    # ---- digging, the tools, the heads: the sneaky caper (tiptoes first, then the band)
    caper(m, r, ST["cavando"], ST["ferramentas"], ST["cavando"], drums=False, comp=False, gain=0.85)
    caper(m, r, ST["ferramentas"], ST["ronda"], ST["ferramentas"], gain=0.9)
    for i, t0 in enumerate((C["papel"], C["sabao"], C["tinta"], C["cabelo"])): place(m, glock(m2f([74, 78, 81, 86][i]), 0.5, rng(70 + i), 0.9), t0 + 0.02, 0.4)
    # ---- the night round: a suspense pad and a heartbeat-like low pluck
    chord_pad(m, r, [38, 44, 50], ST["ronda"], ST["junho"], vel=0.42, warm=500)
    for i in range(int((ST["junho"] - ST["ronda"]) / 0.75)): place(m, pluck(m2f(31), 0.7, rng(300 + i), dur=0.3, bright=0.1), ST["ronda"] + 0.2 + i * 0.75, 0.55)
    # ---- June 11: the escape caper with drums (the band runs to the sea); the raft: a softer caper
    stab(m, r, [62, 65, 69], C["y11"], 0.7, 0.3, cym=False)
    caper(m, r, ST["buraco"], ST["bote"], ST["buraco"], double=True, tune=False, gain=0.95)
    caper(m, r, ST["bote"], ST["manha"], ST["bote"], drums=False, gain=0.85)
    # ---- the morning: a calm pad; FUGIRAM: stab + cymbal
    chord_pad(m, r, [50, 55, 59], ST["manha"], C["cabecas8"], vel=0.3, warm=900)
    stab(m, r, [61, 64, 67, 70], C["cabecas8"], 1.0, 0.5, cym=True, timp=37)
    # ---- never found: a mystery drone; the FBI: a low pad
    chord_pad(m, r, [26, 33, 38], ST["nunca"], ST["carta"], vel=0.42, warm=420)
    stab(m, r, [50, 53, 57], C["afogaram"], 0.75, 0.36, cym=False, timp=38)
    # ---- 2013: the letter, a music box over a pad
    chord_pad(m, r, [50, 53, 57], ST["carta"], ST["analise"], vel=0.3, warm=700)
    tune = [74, 77, 81, 79, 77, 76, 74, 73, 74, 77, 81, 86]
    for i, n in enumerate(tune):
        t_ = ST["john"] + 0.1 + i * 0.42
        if t_ < ST["analise"]: place(m, pn(musicbox(m2f(n), 0.5, rng(400 + i), 1.2), 0.15), t_, 0.5)
    # ---- the analysis: tension; INCONCLUSIVO: stab
    chord_pad(m, r, [38, 44, 50], ST["analise"], ST["voce"], vel=0.38, warm=500)
    stab(m, r, [61, 64, 67, 70], C["inconc"], 0.9, 0.45, cym=False, timp=37)
    # ---- the question: hush, the button
    chord_pad(m, r, [50, 53, 57], ST["voce"], DUR, vel=0.25, warm=700)
    end = C["comenta"] + 0.2
    for i, n in enumerate((62, 65, 69, 74)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 1.2), 0.2), end + i * 0.06, 0.55)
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


def clink_(r):
    return G.clink(r)


def sniff(r):
    y = np.zeros(ns(0.5))
    for i in range(3):
        b = bp(r.standard_normal(ns(0.07)), 1800, 6000, 1) * np.sin(np.pi * np.linspace(0, 1, ns(0.07))) * 0.6
        i0 = ns(0.12 * i); y[i0:i0 + len(b)] += b
    return y


def crackle(r, d=1.6):
    y = lp(r.standard_normal(ns(d)), 900) * 0.25
    for k in range(int(d * 18)):
        i0 = int(r.random() * (ns(d) - 400)); y[i0:i0 + 300] += hp(r.standard_normal(300), 2500) * np.exp(-np.arange(300) / 40) * 0.7
    return y * np.clip(tt(d) / 0.2, 0, 1)


def siren(r, d=1.6):
    t = tt(d); f = 650 + 250 * (np.sin(TAU * 1.2 * t) > 0)
    y = np.sin(TAU * np.cumsum(f) / SR) * 0.5 + 0.2 * np.sin(2 * TAU * np.cumsum(f) / SR)
    return lp(y, 2500) * np.clip(t / 0.1, 0, 1) * np.clip((d - t) / 0.3, 0, 1) * 0.5


def drill(r, d=1.2):
    t = tt(d); y = np.sin(TAU * 220 * t + 3 * np.sin(TAU * 31 * t)) * 0.35 + hp(r.standard_normal(len(t)), 1800) * 0.25
    return bp(y, 300, 5000, 1) * np.clip(t / 0.08, 0, 1) * np.clip((d - t) / 0.15, 0, 1) * 0.6


def build_sfx():
    r = rng(62)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    # a soft whoosh on every change of place (the cell and the island share a set: list the island cuts too)
    island = ("ilha", "y1962", "telhado", "bote", "nunca", "voce")
    where = lambda k: C["sets"][k] + (":i" if C["names"][k] in island else "")
    for k in range(1, len(C["cuts"])):
        if where(k) != where(k - 1): P(whoosh(r, 0.35, 0.2), C["cuts"][k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    # the sea and the wind under every island shot
    for k in range(len(C["cuts"])):
        if C["names"][k] in island:
            a = C["cuts"][k]; b = C["cuts"][k + 1] if k + 1 < len(C["cuts"]) else DUR
            P(G.water_bed(b - a + 0.3, r, close=0.6), a, 0.45); P(G.breeze(b - a + 0.3, r, level=0.8), a, 0.3)
    # hook: shh, a fake snore, the torch click; MENTIRA: stamp + a crack
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(snore(r, 0.9), 0.75, 0.45); P(tick(r), 0.05, 0.35)
    P(stamp_thunk(r), C["mentira"], 0.85); P(G.wood_crack(r) * 0.5, C["mentira"] + 0.02, 0.35)
    # the island: a far foghorn; the stamp
    P(pn(brass(m2f(36), 1.6, 0.7, rng(5), kind="horn"), -0.3), ST["ilha"] + 0.3, 0.35)
    P(pop(r, 1200), C["alca1"], 0.45); P(stamp_thunk(r), C["ninguem"], 0.75)
    P(ting(r, [86], 0.5), C["y1962"], 0.35); P(pop(r, 1400), C["gelada"] - 0.3, 0.4)
    # digging: scraping; the spoon glint, the drill
    for k in range(int((ST["ferramentas"] - ST["cavando"] - 0.3) / 0.28)): P(scribble(0.22, r), ST["cavando"] + 0.3 + k * 0.28, 0.3, -0.2)
    P(pop(r, 1500), C["meses"], 0.4)
    P(pop(r, 1100), C["colher"], 0.45); P(ting(r, [98], 0.4), C["colher"] + 0.15, 0.3)
    P(pop(r, 900), C["furad"], 0.45); P(drill(r, 1.1), C["furad"] + 0.15, 0.4); P(pop(r, 1300), C["aspir"], 0.4)
    # the heads: pops; the recipe items
    for i in range(3): P(pop(r, 1000 + 150 * i), C["cabecas4"] + i * 0.18, 0.4)
    for i, k in enumerate(("papel", "sabao", "tinta", "cabelo")): P(pop(r, 1200 + 120 * i), C[k], 0.45)
    # the round: boots, the name tag, the torch click
    for k in range(int((ST["lanterna"] - ST["ronda"]) / 0.5)): P(G.boot(r, 0.6) * 0.6, ST["ronda"] + 0.1 + k * 0.5, 0.3, 0.1)
    P(pop(r, 1500), C["imag"] + 0.1, 0.4); P(tick(r), C["lanterna"] - 0.2, 0.4); P(pop(r, 1500), C["cara"], 0.35)
    # June 11: the calendar; the grille comes off, the poof; up and down: running steps
    P(page_flip(r), C["y11"], 0.5)
    P(door_clank(r) * 0.6, ST["buraco"] + 0.05, 0.45); P(poof(r), C["buraco"] + 0.25, 0.5)
    for k in range(int((C["desceram"] - ST["telhado"]) / 0.16)): P(G.stroll_step(r, 0.3) * 0.6, ST["telhado"] + k * 0.16, 0.25, (k % 2) * 0.4 - 0.2)
    P(slide_whistle(0.6, 1400, 500, r), C["desceram"], 0.3)
    # the raft: paddles, the title pop
    for k in range(int((ST["manha"] - ST["bote"]) / 0.6)): P(G.bubbles(0.3, r, 18) * 0.7, ST["bote"] + 0.2 + k * 0.6, 0.3, (k % 2) * 0.4 - 0.2)
    P(pop(r, 1200), C["c50"], 0.45)
    # the morning: the count bell, keys, the cell door; FUGIRAM: gasp, stamp, siren
    P(ting(r, [79, 79], 0.5, 0.35), ST["manha"] + 0.05, 0.45); P(G.rattle(0.5, r) * 0.6, C["contagem"], 0.35)
    P(G.creak(0.7, r, rate0=90, rate1=150) * 0.6, ST["acharam"] + 0.05, 0.3)
    P(gasp(r, 1), C["acharam"] + 0.05, 0.6); P(stamp_thunk(r), C["cabecas8"], 0.85); P(siren(r, 1.0), C["cabecas8"] + 0.25, 0.3)
    # never found: pops on the question marks, the stamp
    for i in range(3): P(pop(r, 1100 + 200 * i), C["tres9"] + i * 0.3, 0.4)
    P(stamp_thunk(r), C["mortos"], 0.75)
    # the FBI file: page, stamp
    P(page_flip(r), ST["fbi"] + 0.1, 0.6); P(stamp_thunk(r), C["afogaram"], 0.8)
    # 2013: the year, the envelope, the pen
    P(ting(r, [86, 91], 0.5), C["y2013"], 0.35); P(paper_rip(r, 0.35), C["carta"], 0.45)
    P(scribble(ST["analise"] - ST["john"] - 0.4, r), ST["john"] + 0.15, 0.25)
    # the analysis: clock ticks; INCONCLUSIVO: stamp
    t_ = ST["analise"] + 0.1
    while t_ < C["inconc"]: P(tick(r), t_, 0.35); t_ += 0.5
    P(stamp_thunk(r), C["inconc"], 0.85)
    # the question, the comment pop
    P(pop(r, 1500), C["lado"], 0.4); P(pop(r, 900), C["comenta"] - 0.25, 0.45)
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
