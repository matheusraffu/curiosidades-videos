#!/usr/bin/env python3
"""Stems for "O túnel do Banco Central" (Fortaleza, 2005) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, stabs on TÚNEL and the vault, the sneaky caper (D minor) for the gang,
                  the bright D-major caper for the sunny street, a busy double-time caper for the digging and the heist,
                  bulb glocks, a night pad with tiptoes for Saturday, big stabs on CRAC and MILHÕES, a hush for the alarm
                  that does not ring, a chase caper for the road, a sad trombone for the arrests, a mystery pad for the money
                  that never turned up, a button on the question.
  work/sfx.wav    birds and a breeze in the street, a low rumble in the tunnel, a hum in the vault, the shh, whooshes on
                  place changes, stamps, card pops, hammer hits, the floor cracking with debris, bulb tings, a fan, footsteps,
                  page flips, clock ticks, coins and a cash-register ting, the vault door, a truck engine, a police whistle and
                  a siren, money bursting out, the jail clang."""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
from lib149 import (kick, rim, tick, ting, pop, poof, stamp_thunk, paper_rip, page_flip, scribble, gavel, gulp,
                    slide_whistle, impact, gasp, groan, cheer, glass, popper, ref_whistle)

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
NAMES = C["names"]
END = {n: (C["cuts"][i + 1] if i + 1 < len(C["cuts"]) else DUR) for i, n in enumerate(NAMES)}
PLACE = {"hookA": "tunel", "hookB": "tunel", "hookC": "cofre", "toneladas": "cofre", "disfarce": "rua", "fortaleza": "rua", "casa": "rua",
         "ninguem": "rua", "dentro": "quarto", "cavam": "tunel", "meses": "tunel", "oitenta": "mesa", "luz": "tunel", "imagina": "rua",
         "soloja": "rua", "piora": "tunel", "sabado": "cofreN", "furam": "cofreN", "pilhas": "cofreN", "milhoes": "cofreN", "alarme": "cofreN",
         "adivinha": "cofre", "segunda": "cofre", "maior": "mesa", "detalhe": "quarto", "atencao": "rua", "quatro": "estrada",
         "policia": "estrada", "carros": "estrada", "prisoes": "quarto", "vazio": "cofre", "nunca": "cofre", "voce": "rua"}
norm = lambda x: x / (np.max(np.abs(x)) + 1e-12)
_cache = {}
def cached(key, fn):
    if key not in _cache: _cache[key] = fn()
    return _cache[key]

# ================================================================================ the caper (swing 4/4, D minor / D major)
BPM = 120.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
SW = 0.64
PROG = ["Dm", "Bb", "Gm", "A7"]
MAJ = ["D", "G", "A7", "D"]
CH = {"Dm": [62, 65, 69], "Bb": [62, 65, 70], "Gm": [62, 67, 70], "A7": [61, 64, 67, 69], "D": [62, 66, 69], "G": [62, 67, 71]}
WALK = {"Dm": [38, 41, 45, 35], "Bb": [34, 38, 41, 42], "Gm": [43, 46, 38, 44], "A7": [45, 40, 43, 39], "D": [38, 42, 45, 44], "G": [43, 47, 38, 44]}
TUNE = [[(0, 69, 0.8), (SW, 70, 0.3), (1, 69, 0.8), (2, 74, 0.8), (3, 72, 0.45), (3 + SW, 69, 0.6)],
        [(0, 70, 0.8), (1, 74, 0.8), (2, 77, 1.1), (3, 76, 0.5), (3 + SW, 74, 0.6)],
        [(0, 70, 0.8), (SW, 69, 0.3), (1, 67, 0.8), (2, 70, 0.8), (3, 74, 1.0)],
        [(0, 73, 0.8), (1, 76, 0.8), (2, 79, 0.6), (2 + SW, 77, 0.3), (3, 76, 0.9)]]
TUNE_MAJ = [[(0, 66, 0.8), (SW, 67, 0.3), (1, 69, 0.8), (2, 74, 0.8), (3, 71, 0.45), (3 + SW, 69, 0.6)],
            [(0, 71, 0.8), (1, 74, 0.8), (2, 79, 1.1), (3, 78, 0.5), (3 + SW, 76, 0.6)],
            [(0, 73, 0.8), (SW, 76, 0.3), (1, 79, 0.8), (2, 76, 0.8), (3, 73, 1.0)],
            [(0, 74, 0.8), (1, 78, 0.8), (2, 81, 0.6), (2 + SW, 78, 0.3), (3, 74, 0.9)]]


def ride(vel, r):
    d = 0.5; t = tt(d)
    y = hp(r.standard_normal(len(t)), 5500) * np.exp(-t / 0.09) + 0.25 * modal(d, [(5200, 1, 0.18), (7400, 0.6, 0.12)], r)
    return y * vel * 0.5


def caper(m, r, t0, t1, anchor, tune=True, drums=True, bass=True, comp=True, gain=1.0, double=False, prog=None, tunes=None):
    """the band from t0 to t1 on a bar grid anchored at `anchor`"""
    prog = prog or PROG
    tunes = tunes or TUNE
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
            if comp and k in (1, 3) and t0 - 1e-6 <= tk < t1:
                for n_ in CH[ch]:
                    p_ = cached(("cp", n_), lambda: pluck(m2f(n_), 0.45, rng(n_ + 11), dur=0.22, bright=0.55, pos=0.13))
                    place(m, pn(p_, -0.3), tk + 0.004 * (n_ % 3), 0.32 * gain)
        if tune:
            for bb, note, d in tunes[b % 4]:
                tn = bt + bb * BEAT
                if t0 - 1e-6 <= tn < t1:
                    v = cached(("vb", note, d), lambda: vibes(m2f(note), 0.55, rng(note), dur=d * BEAT + 0.5, damp=d * BEAT + 0.05))
                    place(m, pn(v, 0.25), tn, 0.5 * gain)


def chord_pad(m, r, chord, t0, t1, vel=0.4, warm=900, oct_=0, att=0.5):
    if t1 <= t0: return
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


def tiptoe(m, t0, notes=(45, 50, 52), gap=0.35, gain=0.55):
    for i, n in enumerate(notes): place(m, pluck(m2f(n), 0.6, rng(80 + i + n), dur=0.4, bright=0.2), t0 + i * gap, gain)


def build_music():
    r = rng(2005)
    m = np.zeros((2, N + SR))
    # ---- hook: hush + tiptoes; TÚNEL: a stab; the vault: a snare roll up to a bright stab on BANCO CENTRAL
    chord_pad(m, r, [50, 53, 57], 0.0, C["tunel"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    stab(m, r, [62, 65, 69, 74], C["tunel"], 1.0, 0.45, timp=38)
    chord_pad(m, r, [50, 53, 57, 62], ST["hookC"], C["banco0"], vel=0.3, warm=800)
    place(m, pn(snare_roll(0.0, C["banco0"] - C["cofre0"], 0.15, 0.6, r), -0.1), C["cofre0"], 0.45)
    stab(m, r, [62, 66, 69, 74], C["banco0"], 0.95, 0.4, timp=38)
    # ---- 3.5 tonnes: the sneaky caper, a heavy stab; the disguise: the caper without drums, a glock wink on MELHOR
    caper(m, r, ST["toneladas"], ST["disfarce"], ST["toneladas"], gain=0.9)
    stab(m, r, [50, 53, 57, 62], C["toneladas"], 1.0, 0.45, timp=38)
    caper(m, r, ST["disfarce"], ST["fortaleza"], ST["toneladas"], drums=False, gain=0.85)
    for i, n in enumerate((81, 85, 88)): place(m, pn(glock(m2f(n), 0.4, rng(300 + i), 0.6), 0.2), C["melhor"] + i * 0.12, 0.35)
    # ---- Fortaleza, 2005: the bright caper through the shop and the neighbours; a sparkle when the house becomes the shop
    caper(m, r, ST["fortaleza"], ST["dentro"], ST["fortaleza"], prog=MAJ, tunes=TUNE_MAJ, gain=0.95)
    for i, n in enumerate((74, 78, 81, 86)): place(m, glock(m2f(n), 0.5, rng(n), 1.0), C["vira"] + i * 0.07, 0.4)
    # ---- inside, they dig: the busy minor caper; three months: a stab
    caper(m, r, ST["dentro"], ST["oitenta"], ST["dentro"], double=True, gain=0.9)
    stab(m, r, [62, 65, 69], C["tres5"], 0.8, 0.3, cym=False)
    # ---- 80 m under the street: a tense pad and tiptoes; the light: glocks, a warm pad
    chord_pad(m, r, [38, 45, 50], ST["oitenta"], ST["luz"] + 0.2, vel=0.32, warm=700)
    tiptoe(m, ST["oitenta"] + 0.1, (45, 48, 50, 52, 53), 0.42, 0.5)
    stab(m, r, [57, 62, 65], C["oitenta"], 0.7, 0.3, cym=False, timp=38)
    chord_pad(m, r, [50, 54, 57, 62], C["luz"], ST["imagina"] + 0.1, vel=0.3, warm=1000, att=0.6)
    for i, n in enumerate((79, 83, 86, 88, 91)): place(m, pn(glock(m2f(n), 0.45, rng(600 + i), 0.8), 0.2 * (-1) ** i), C["luz"] + 0.05 + i * 0.12, 0.35)
    # ---- imagine walking past: the light caper (major, no drums); "just the grass shop": a little shrug
    caper(m, r, ST["imagina"], ST["piora"], ST["imagina"], prog=MAJ, tunes=TUNE_MAJ, drums=False, gain=0.85)
    for i, n in enumerate((74, 71)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 0.8), 0.2), C["ah"] + 0.1 + i * 0.2, 0.45)
    # ---- but wait, it gets worse: hush, a stab on PIORA
    chord_pad(m, r, [50, 53, 57], ST["piora"], C["piora"], vel=0.26, warm=700)
    stab(m, r, [61, 64, 67, 70], C["piora"], 1.0, 0.4, timp=37)
    # ---- Saturday night: a dark pad with tiptoes; CRAC: a big stab
    chord_pad(m, r, [38, 41, 45], ST["sabado"], C["furam"] + 0.1, vel=0.36, warm=600)
    tiptoe(m, ST["sabado"] + 0.2, (45, 44, 45, 48), 0.36, 0.5)
    stab(m, r, [50, 56, 62], C["furam"], 1.0, 0.45, timp=38)
    # ---- face to face with the money: the double-time caper; 164 MILLION: a big stab
    caper(m, r, C["furam"] + 0.4, ST["alarme"], C["furam"] + 0.4, double=True, gain=0.95)
    for i, n in enumerate((74, 78, 81, 86, 90)): place(m, glock(m2f(n), 0.5, rng(n + 7), 1.0), C["cinquenta"] + i * 0.06, 0.38)
    stab(m, r, [62, 66, 69, 74], C["milhoes"], 1.0, 0.45, timp=38)
    # ---- the alarm: a hush; did not ring: a droopy vibes figure
    chord_pad(m, r, [50, 53, 57], ST["alarme"], ST["adivinha"], vel=0.2, warm=600)
    for i, n in enumerate((69, 65, 62)): place(m, pn(vibes(m2f(n), 0.45, rng(n + 1), 0.7), 0.2), C["nao12"] + i * 0.16, 0.45)
    # ---- guess when the bank noticed: tiptoes; MONDAY: a stab
    chord_pad(m, r, [50, 53, 57], ST["adivinha"], C["segunda"], vel=0.28, warm=700)
    tiptoe(m, ST["adivinha"] + 0.15, (45, 48, 50, 52), 0.34, 0.5)
    stab(m, r, [62, 65, 68, 74], C["segunda"], 1.0, 0.42, timp=38)
    # ---- the biggest bank theft in Brazil: a fanfare stab, the bright caper
    stab(m, r, [62, 66, 69, 74], C["maior14"], 0.95, 0.4, timp=38)
    caper(m, r, C["maior14"] + 0.4, ST["detalhe"], C["maior14"] + 0.4, prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- the catch: hush; too much money: nervous tiptoes
    chord_pad(m, r, [50, 53, 57], ST["detalhe"], ST["quatro"], vel=0.28, warm=700)
    tiptoe(m, ST["detalhe"] + 0.1, (45, 48, 50), 0.3, 0.5)
    tiptoe(m, ST["atencao"] + 0.2, (50, 49, 50, 49, 50), 0.28, 0.45)
    # ---- the road: the chase caper (double time); DINHEIRO: a stab
    caper(m, r, ST["quatro"], ST["prisoes"], ST["quatro"], double=True, gain=0.95)
    stab(m, r, [62, 66, 69, 74], C["dentro17"], 1.0, 0.42, timp=38)
    # ---- arrests: a low stab and the sad trombone
    stab(m, r, [50, 53, 56], C["prisoes"], 0.9, 0.4, cym=False, timp=38)
    sad_trombone(m, r, C["prisoes"] + 0.15)
    # ---- most of the money: a mystery pad; NUNCA: a minor stab
    chord_pad(m, r, [38, 45, 50, 53], ST["vazio"], ST["voce"] + 0.2, vel=0.32, warm=650, att=0.6)
    for i, n in enumerate((74, 77, 81)): place(m, pn(vibes(m2f(n), 0.4, rng(n + 2), 1.0), 0.25), ST["vazio"] + 0.3 + i * 0.35, 0.4)
    stab(m, r, [50, 53, 57, 62], C["nunca"], 1.0, 0.45, timp=38)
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


def coins(r, n=6):
    y = np.zeros(ns(0.9))
    for i in range(n):
        c = G.clink(r, f0=2400 + 900 * r.random(), dur=0.12)
        i0 = ns(0.06 * i + 0.02 * r.random()); seg = c[: len(y) - i0]; y[i0:i0 + len(seg)] += seg * 0.6
    return y


def edge(n, a=0.3):
    k = np.arange(n); return np.clip(np.minimum(k / ns(a), (n - k) / ns(a)), 0, 1)


def rumble(dur, r, f=110, mod=0.0, rate=0.0):
    n = ns(dur); y = lp(r.standard_normal(n), f, 2)
    if mod: y = y * (1 + mod * np.sin(TAU * rate * np.arange(n) / SR))
    return norm(y) * 0.5 * edge(n)


def hum(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    y = 0.6 * np.sin(TAU * 120 * t) + 0.25 * np.sin(TAU * 240 * t) + 0.12 * np.sin(TAU * 360 * t) + 0.05 * hp(r.standard_normal(n), 3000)
    return y * 0.3 * edge(n, 0.2)


def fan(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 250, 1400, 2) * (0.7 + 0.3 * np.sin(TAU * 18 * t)) * np.clip(t / 0.5, 0, 1)
    return norm(y) * 0.4 * np.clip((dur - t) / 0.2, 0, 1)


def siren(dur, r, f1=760, f2=1010, half=0.42):
    n = ns(dur); t = np.arange(n) / SR
    f = np.where((t // half) % 2 == 0, f1, f2)
    ph = TAU * np.cumsum(f) / SR
    y = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return bp(y, 500, 3500, 2) * 0.35 * edge(n, 0.15)


def clang(r):
    a = 0.9 * modal(1.4, [(310, 1, 0.9), (720, 0.7, 0.6), (1240, 0.5, 0.4), (2010, 0.3, 0.25)], r)
    b = bp(r.standard_normal(ns(0.1)), 800, 6000, 1) * np.exp(-tt(0.1) / 0.015)
    y = np.zeros(len(a)); y += a; y[: len(b)] += b
    return y * 0.7


def hiss(r, d=0.6):
    return hp(r.standard_normal(ns(d)), 2500) * np.exp(-tt(d) / 0.25) * 0.3


def strikes(t0, t1, rate, ph):
    """the hit times of story.js's strike(t, rate, ph) (struck at phase 0.35 of each cycle)"""
    out, k = [], np.floor(t0 * rate + ph) - 1
    while True:
        t = (k + 0.35 - ph) / rate; k += 1
        if t >= t1: break
        if t >= t0: out.append(t)
    return out


def build_sfx():
    r = rng(28)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts = C["cuts"]
    for k in range(1, len(cuts)):
        if PLACE[NAMES[k]] != PLACE[NAMES[k - 1]]: P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    # beds per place
    for k, n in enumerate(NAMES):
        a, b, pl = cuts[k], END[n], PLACE[n]
        if pl == "rua":
            P(G.bird_chirps(b - a + 0.2, r, density=0.5), a, 0.22, 0.3); P(G.breeze(b - a + 0.2, r, level=0.6), a, 0.16)
        elif pl == "estrada":
            P(G.breeze(b - a + 0.2, r, level=0.8), a, 0.18); P(rumble(b - a + 0.2, r, 90, 0.3, 23), a, 0.35)
        elif pl == "tunel":
            P(rumble(b - a + 0.2, r, 160), a, 0.22)
        elif pl in ("cofre", "cofreN"):
            P(hum(b - a + 0.2, r), a, 0.08 if pl == "cofre" else 0.04)
    # hook: shh, the rush, the stamp, the floor breaks and the boss pops up, the title
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(G.whoosh(0.5, r, peak=0.25), ST["hookB"], 0.4)
    P(stamp_thunk(r), C["tunel"], 0.85)
    P(G.wood_crack(r), C["cofre0"] - 0.3, 0.5); P(G.rattle(0.9, r, density=40.0, heavy=True), C["cofre0"] - 0.25, 0.4); P(pop(r, 1100), C["banco0"], 0.45)
    # 3.5 tonnes: bricks thump, the weight slams
    for i in range(int((END["toneladas"] - ST["toneladas"]) * 1.3)):
        P(G.push_thump(r), ST["toneladas"] + (i + 0.75) / 1.3, 0.3, 0.2)
    P(impact(r), C["toneladas"], 0.6); P(stamp_thunk(r), C["toneladas"] + 0.02, 0.5)
    # the disguise: the magnifier, the title
    P(pop(r, 1500), C["disfarce"], 0.4); P(pop(r, 1100), C["melhor"], 0.45)
    # Fortaleza 2005: titles; the house becomes the shop: a sparkle
    P(pop(r, 1200), C["fortaleza"], 0.45); P(pop(r, 1100), C["y2005"], 0.45)
    P(pop(r, 1000), C["alugada"], 0.4); P(poof(r), C["vira"], 0.5); P(ting(r, [86, 91], 0.45), C["vira"] + 0.1, 0.35)
    # inside: the ladder creaks; they dig: hammer hits; three months: page flips
    P(G.creak(0.5, r), ST["dentro"] + 0.05, 0.3); P(G.clink(r, f0=1800, dur=0.2), ST["dentro"] + 0.4, 0.3)
    for t in strikes(ST["cavam"], END["cavam"], 3.2, 0.0): P(G.hammer_hit(r, 0.8), t, 0.4, -0.25)
    for t in strikes(ST["cavam"], END["cavam"], 3.2, 0.5): P(G.hammer_hit(r, 0.7), t, 0.35, 0.25)
    for t in strikes(ST["meses"], END["meses"], 1.6, 0.0): P(G.hammer_hit(r, 0.6), t, 0.3, -0.2)
    P(G.rattle(0.6, r, density=25.0), C["cavam"], 0.3)
    for t in (ST["meses"] + 0.05, C["tres5"], C["meses"]): P(page_flip(r), t, 0.55)
    # 80 m: the line is drawn, the label pops
    P(page_flip(r), ST["oitenta"] + 0.05, 0.6); P(scribble(1.6, r), ST["oitenta"] + 0.2, 0.3); P(pop(r, 1100), C["oitenta"], 0.45)
    # light: a ting per bulb; ventilation: the fan
    for i in range(6): P(ting(r, [88 + (i % 3) * 2], 0.3), C["luz"] + i / 16, 0.25, 0.2 * (-1) ** i)
    P(fan(END["luz"] - C["vent"] + 0.3, r), C["vent"], 0.45, -0.3); P(pop(r, 1000), C["vent"], 0.4)
    # imagine walking past: footsteps; VOCÊ; the thought cloud
    for i in range(int((END["imagina"] - ST["imagina"]) / 0.42)): P(G.stroll_step(r, 0.4), ST["imagina"] + 0.15 + i * 0.42, 0.3, 0.1 * (-1) ** i)
    P(pop(r, 1300), C["voce7"], 0.4); P(poof(r), C["ah"], 0.35)
    # it gets worse: the stamp
    P(stamp_thunk(r), C["piora"], 0.8)
    # Saturday night: the calendar, a clock ticks; CRAC
    P(page_flip(r), C["sabado"], 0.5)
    for i in range(int((C["furam"] - ST["sabado"]) / 0.5)): P(tick(r), ST["sabado"] + 0.1 + i * 0.5, 0.3)
    P(G.hammer_hit(r, 1.0), C["furam"] - 0.5, 0.35); P(G.hammer_hit(r, 1.0), C["furam"] - 0.2, 0.4)
    P(G.wood_crack(r), C["furam"], 0.7); P(impact(r), C["furam"], 0.6); P(G.rattle(1.2, r, density=40.0, heavy=True), C["furam"] + 0.05, 0.5)
    P(stamp_thunk(r), C["furam"] + 0.03, 0.5)
    # the money: a gasp, the note, coins
    P(gasp(r, 2), C["pilhas"], 0.45); P(pop(r, 900), C["cinquenta"], 0.45); P(coins(r), C["cinquenta"] + 0.1, 0.4)
    # 164 million: the counter ticks, ka-ching, bricks thump
    for i in range(int((C["milhoes"] - C["cento"]) / 0.07)): P(tick(r), C["cento"] + i * 0.07, 0.18)
    P(ting(r, [84, 91], 0.5), C["milhoes"], 0.5); P(coins(r, 9), C["milhoes"] + 0.05, 0.5)
    for i in range(int((END["milhoes"] - ST["milhoes"]) * 1.5)): P(G.push_thump(r), ST["milhoes"] + (i + 0.8) / 1.5, 0.25, 0.2)
    # the alarm: the question mark; did not ring: a droopy whistle and the stamp
    P(pop(r, 1600), C["alarme"], 0.4); P(slide_whistle(0.5, 900, 500, r), C["nao12"] - 0.05, 0.25); P(stamp_thunk(r), C["nao12"], 0.75)
    # Monday: the question mark, the vault door, a gasp, the calendar stamp
    P(pop(r, 1600), C["adivinha"], 0.4)
    P(G.creak(1.4, r, rate0=60, rate1=90), C["percebeu"], 0.4); P(G.bolt_strain(r, 0.8), C["percebeu"] - 0.1, 0.3)
    P(gasp(r, 1), C["segunda"] + 0.05, 0.5); P(stamp_thunk(r), C["segunda"], 0.75)
    # the paper, the flag
    P(page_flip(r), ST["maior"] + 0.05, 0.7); P(pop(r, 1100), C["brasil"], 0.4); P(G.flag_flutter(END["maior"] - C["brasil"], r), C["brasil"], 0.2)
    # the catch: the magnifier; too much money: coins in the sacks, question marks
    P(pop(r, 1500), C["detalhe"], 0.4)
    P(coins(r, 5), ST["atencao"] + 0.2, 0.35); P(pop(r, 1600), C["atencao"], 0.35); P(pop(r, 1500), C["atencao"] + 0.1, 0.35); P(gulp(r), C["atencao"] + 0.3, 0.35)
    # the road: the title, the whistle, brakes, the siren; DINHEIRO: money bursts out
    P(pop(r, 1100), C["quatro"], 0.45)
    P(ref_whistle(0.5, r), C["para"] - 0.05, 0.4); P(hiss(r), C["para"] + 0.15, 0.4)
    P(siren(END["carros"] - ST["policia"] + 0.2, r), ST["policia"], 0.22, -0.4)
    P(pop(r, 1100), C["minas"], 0.45)
    P(G.push_thump(r), C["dentro17"] - 0.05, 0.4); P(G.whoosh(0.5, r, peak=0.2), C["dentro17"], 0.4); P(stamp_thunk(r), C["dentro17"], 0.75)
    for i in range(5): P(page_flip(r), C["dentro17"] + 0.1 + i * 0.15, 0.3, 0.3 * (-1) ** i)
    P(coins(r, 8), C["dentro17"] + 0.15, 0.4)
    # arrests: the clang, the stamp
    P(clang(r), C["prisoes"], 0.6); P(stamp_thunk(r), C["prisoes"] + 0.12, 0.6)
    # never turned up: the question mark, the stamp
    P(pop(r, 1600), C["dinheiro19"], 0.4); P(stamp_thunk(r), C["nunca"], 0.85)
    # the question: the bubble, the comment pop
    P(pop(r, 1500), C["voce20"] + 0.1, 0.4); P(pop(r, 900), C["comenta"] - 0.25, 0.45)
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
