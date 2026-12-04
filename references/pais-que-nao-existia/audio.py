#!/usr/bin/env python3
"""Stems for "O país que não existia" (Poyais, 1822) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, stabs on the stamps, the sneaky caper for the con, the bright caper for the
                  dream (the painting, the paradise, the acquittal, the pension), a tense pad for the crossing, tiptoes for
                  "cadê?", a big low stab on SÓ MATO and NUNCA EXISTIU, a quiet sad pad for the jungle and the night,
                  a snare roll for the arrest, a button on the question.
  work/sfx.wav    whooshes on place changes, the sea and the creaking ship, birds in the jungle, crickets at night, mosquitoes,
                  stamps, card pops, page flips, coins, a small applause, a gavel, a flag."""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
from lib149 import (kick, rim, tick, ting, pop, poof, stamp_thunk, paper_rip, page_flip, scribble, gavel, gulp, crowd_bed,
                    slide_whistle, impact, gasp, groan, cheer, glass, popper, shaker, clap, ref_whistle)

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
def cached(key, fn):
    if key not in _cache: _cache[key] = fn()
    return _cache[key]

# ================================================================================ the caper (swing 4/4, D minor)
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


def tiptoe(m, t0, notes=(45, 50, 52), gap=0.35, gain=0.55):
    for i, n in enumerate(notes): place(m, pluck(m2f(n), 0.6, rng(80 + i + n), dur=0.4, bright=0.2), t0 + i * gap, gain)


def sparkle(m, t, notes=(81, 85, 88), gap=0.1, gain=0.4, seed=300):
    for i, n in enumerate(notes): place(m, pn(glock(m2f(n), 0.4, rng(seed + i), 0.6), 0.2), t + i * gap, gain)


def build_music():
    r = rng(1822)
    m = np.zeros((2, N + SR))
    roll = lambda t0, t1, g=0.4: [place(m, pn(snare(v_, r, 0.12, snappy=0.7), -0.1), t_, g) for t_, v_ in snare_roll(t0, t1, 0.25, 0.75, r)]
    # ---- hook: hush + tiptoes; the idea: a plink; PAÍS: a stab; VENDEU: the bright stab
    chord_pad(m, r, [50, 53, 57], 0.0, C["vendeu"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    sparkle(m, C["inventou"], (81, 86), 0.08, 0.35, 10)
    stab(m, r, [50, 53, 57, 62], C["pais0"], 1.0, 0.45, timp=38)
    stab(m, r, [62, 66, 69, 74], C["vendeu"], 0.95, 0.4, cym=False)
    # ---- the buyers and the ship: the bright caper
    caper(m, r, ST["compraram"], ST["londres"], ST["compraram"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- London, the general: the sneaky caper; PRÍNCIPE: a stab and the sparkle of the crown
    caper(m, r, ST["londres"], ST["mapa"], ST["londres"], gain=0.85)
    stab(m, r, [62, 66, 69, 74], C["principe3"], 0.9, 0.4, timp=38)
    sparkle(m, C["principe3"] + 0.12, (81, 85, 88), 0.09, 0.4, 20)
    # ---- the dream country: the bright caper; OURO: sparkles
    caper(m, r, ST["mapa"], ST["guia"], ST["mapa"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    sparkle(m, C["ouro"], (81, 85, 88, 93), 0.08, 0.45, 30)
    # ---- the con: the sneaky caper doubled; 200 MIL: a stab; the money: rising plinks
    caper(m, r, ST["guia"], ST["imagina"], ST["guia"], gain=0.85, double=True)
    stab(m, r, [62, 65, 69, 74], C["duzentas"], 0.95, 0.4, timp=38)
    for i in range(9): place(m, pn(glock(m2f(74 + [0, 2, 4, 5, 7, 9, 11, 12, 14][i]), 0.35, rng(600 + i), 0.5), (i % 3 - 1) * 0.3), C["imprimir"] + i * 0.16, 0.28)
    # ---- imagine you: the bright caper to paradise
    caper(m, r, ST["imagina"], ST["piora"], ST["imagina"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    stab(m, r, [62, 66, 69, 74], C["moeda"], 0.85, 0.35, cym=False)
    # ---- but wait, it gets worse: a low stab, a tense pad and timpani for the crossing
    stab(m, r, [50, 53, 56], C["piora"], 0.95, 0.4, cym=True, timp=37)
    chord_pad(m, r, [38, 44, 50], C["piora"] + 0.2, ST["chegam"], vel=0.36, warm=600, att=0.6)
    for k in range(4): place(m, timpani(m2f(38), 0.55, r, 0.6), ST["oceano"] + 0.3 + k * 0.6, 0.45)
    # ---- they arrive: a hopeful chord; CADÊ?: tiptoes; SÓ MATO: the big low stab; NUNCA EXISTIU: another
    chord_pad(m, r, [50, 54, 57], ST["chegam"], ST["cadeCapital"] + 0.3, vel=0.3, warm=900)
    tiptoe(m, C["capital11"], (45, 50, 52), 0.3, 0.5)
    tiptoe(m, C["opera11"], (52, 50, 45), 0.25, 0.5)
    stab(m, r, [38, 41, 44, 50], C["mato"], 1.0, 0.55, timp=33)
    stab(m, r, [50, 53, 56, 62], C["nunca"], 1.0, 0.5, timp=37)
    # ---- no house, no food, the fevers, the night: a quiet sad pad (no drums)
    chord_pad(m, r, [50, 53, 57], C["nunca"] + 0.6, ST["metade"], vel=0.32, warm=600, att=0.8)
    chord_pad(m, r, [46, 50, 53], ST["metade"], ST["principe16"] + 0.2, vel=0.28, warm=500, att=0.6)
    place(m, pn(glock(m2f(69), 0.3, rng(77), 1.4), 0.0), C["metade"] + 0.1, 0.25)
    # ---- and the prince? the sneaky caper; DE NOVO: a stab
    caper(m, r, ST["principe16"], ST["preso"], ST["principe16"], gain=0.85)
    stab(m, r, [50, 53, 57, 62], C["mesmo"], 0.95, 0.4, timp=38)
    # ---- arrested, tried: a snare roll; ABSOLVIDO: the bright stab and the bright caper
    chord_pad(m, r, [38, 44, 50], ST["preso"], C["absolvido"], vel=0.34, warm=650)
    place(m, timpani(m2f(37), 0.8, r, 1.0), C["preso"], 0.6)
    roll(C["julgado"], C["absolvido"] - 0.05, 0.42)
    stab(m, r, [62, 66, 69, 74, 78], C["absolvido"], 1.0, 0.45, timp=38)
    caper(m, r, C["absolvido"] + 0.3, ST["voce"], C["absolvido"] + 0.3, prog=MAJ, tunes=TUNE_MAJ, gain=0.85)
    # ---- PENSÃO DE HERÓI: a stab and sparkles
    stab(m, r, [62, 66, 69, 74], C["pensao"], 0.95, 0.42, timp=38)
    sparkle(m, C["pensao"] + 0.15, (81, 85, 88), 0.09, 0.4, 40)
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


def buzz(r, d=1.2, f=560.0):
    """a mosquito: a thin buzzing saw with a wobbling pitch, fading in and out"""
    t = tt(d)
    fr = f * (1 + 0.04 * np.sin(TAU * 3.1 * t + r.random() * 6) + 0.02 * np.sin(TAU * 11 * t))
    ph = np.cumsum(fr) / SR
    y = 2 * (ph % 1.0) - 1
    y = bp(y, 400, 3500, 2) * (0.6 + 0.4 * np.sin(TAU * 7 * t) ** 2)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
    return y * env * 0.3


def build_sfx():
    r = rng(1823)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts, sets, names, lights = C["cuts"], C["sets"], C["names"], C["lights"]
    for k in range(1, len(cuts)):
        if sets[k] != sets[k - 1]: P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    for k in range(len(cuts)):
        a, b = cuts[k], cuts[k + 1] if k + 1 < len(cuts) else DUR
        d = b - a + 0.2
        if sets[k] == "mar":
            P(G.water_bed(d, r, close=0.8), a, 0.35); P(G.breeze(d, r, level=0.6), a, 0.25)
            P(G.creak(min(1.2, d), r, rate0=90, rate1=140), a + 0.2, 0.18)
        if sets[k] == "mato":
            if lights[k] == "nightF": P(G.crickets(d, r, voices=3), a, 0.22)
            else: P(G.bird_chirps(d, r, density=0.6), a, 0.22); P(G.breeze(d, r, level=0.4), a, 0.15)
            if names[k] in ("chegam", "metade", "cadeCapital", "cadeOpera"): P(G.water_bed(d, r, close=0.5), a, 0.22)
    # hook: shh; the bulb; PAÍS: the slam; VENDEU: the stamp
    P(shh(r), C["psiu"] + 0.02, 0.5); P(pop(r, 1500), C["inventou"], 0.4)
    P(impact(r), C["pais0"], 0.55); P(stamp_thunk(r), C["vendeu"], 0.85)
    # the buyers: the title, the deeds, a small applause
    P(pop(r, 1100), C["centenas"], 0.45); P(page_flip(r), C["compraram"], 0.5); P(page_flip(r), C["compraram"] + 0.1, 0.4)
    P(G.applause(1.2, r, people=10), C["compraram"] + 0.1, 0.25)
    # London: the title; the general: the tag; the medal; the crown; the tag
    P(pop(r, 1100), C["londres"], 0.45); P(pop(r, 1000), C["general"], 0.4)
    P(ting(r, [86, 90], 0.45, 0.07), C["veterano"], 0.4); P(pop(r, 1100), C["guerras"], 0.4)
    P(slide_whistle(0.25, 1600, 900, r), C["principe3"] - 0.25, 0.3); P(ting(r, [88, 93], 0.5, 0.08), C["principe3"], 0.45); P(pop(r, 1000), C["poyais3"], 0.4)
    # the map: a page and the pin; the painting: the tags, the gold
    P(page_flip(r), ST["mapa"] + 0.05, 0.6); P(pop(r, 1400), C["central"], 0.45)
    P(pop(r, 1100), C["capital4"], 0.4); P(pop(r, 1200), C["opera4"], 0.4); P(ting(r, [88, 93, 96], 0.5, 0.07), C["ouro"], 0.45)
    # the guidebook; the deed; the bond and the cash; the money raining
    P(page_flip(r), C["guia"] - 0.2, 0.6); P(page_flip(r), C["vende"], 0.5)
    P(page_flip(r), ST["duzentas"] + 0.05, 0.55); P(stamp_thunk(r), C["duzentas"], 0.85)
    for i in range(3): P(G.clink(r), C["libras"] + i * 0.15, 0.3, (i - 1) * 0.3)
    for i in range(9): P(page_flip(r), C["imprimir"] + i * 0.16, 0.22, (i % 3 - 1) * 0.3)
    P(pop(r, 1100), C["dinheiro"], 0.4)
    # you: the arrow; the purse (coins), the new money
    P(pop(r, 1300), C["voce8"], 0.4)
    for i in range(4): P(G.clink(r), C["economias"] + i * 0.09, 0.25, 0.2)
    P(stamp_thunk(r), C["moeda"], 0.6)
    # paradise: the title; worse: a cash pop; 250: the title
    P(pop(r, 1100), C["paraiso"], 0.4); P(pop(r, 900), ST["piora"] + 0.1, 0.35); P(pop(r, 1100), C["duzentos10"], 0.4)
    # where's the capital? the bubbles; SÓ MATO: the stamp; NUNCA: the X and the stamp
    P(pop(r, 1200), C["capital11"], 0.4); P(pop(r, 1500), C["capital11"] + 0.2, 0.3); P(pop(r, 1200), C["opera11"], 0.4)
    P(stamp_thunk(r), C["mato"], 0.85); P(paper_rip(r, 0.3), C["nunca"], 0.45); P(stamp_thunk(r), C["nunca"] + 0.15, 0.85)
    # no house, no food: the ribbons; the mosquitoes; the fever
    P(pop(r, 1000), C["casa"], 0.4); P(pop(r, 1100), C["comida"], 0.4)
    for i, (f, dt) in enumerate([(560, 0.0), (610, 0.4), (530, 0.9)]): P(buzz(r, 1.6, f), C["malaria"] - 0.1 + dt, 0.4, (i - 1) * 0.5)
    P(pop(r, 1100), C["malaria"], 0.4); P(pop(r, 1000), C["febre"], 0.4)
    P(pop(r, 900), C["metade"], 0.35)
    # the prince: the question, the cash; Europe: the map; France: the flag; DE NOVO: the stamp
    P(pop(r, 1400), C["principe16"], 0.4); P(G.clink(r), C["principe16"] + 0.15, 0.3)
    P(pop(r, 1100), C["europa"], 0.4); P(G.flag_flutter(0.8, r), C["franca"], 0.3); P(stamp_thunk(r), C["mesmo"], 0.85)
    # arrested: the bars slam; tried: the gavel; ABSOLVIDO: the stamp and a small applause
    P(impact(r), C["preso"], 0.5); P(G.clink(r, 300, 0.4), C["preso"] + 0.02, 0.4); P(gavel(r), C["julgado"], 0.55)
    P(stamp_thunk(r), C["absolvido"], 0.85); P(G.applause(1.0, r, people=8), C["absolvido"] + 0.1, 0.22)
    # Venezuela: the flag; the pension: the medal and the stamp
    P(G.flag_flutter(0.8, r), C["venezuela"], 0.3); P(ting(r, [86, 90], 0.45, 0.07), C["pensao"], 0.4); P(stamp_thunk(r), C["pensao"] + 0.1, 0.8)
    # the question: the note, the comment
    P(pop(r, 1100), C["compraria"] + 0.4, 0.4); P(pop(r, 900), C["voce19"] + 0.1, 0.45)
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
