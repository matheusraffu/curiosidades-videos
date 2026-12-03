#!/usr/bin/env python3
"""Stems for "O polvo Paul" (Copa de 2010) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, stabs on the stamps, the bright caper for the aquarium and the betting pool,
                  tiptoes for the test, snare rolls for every pick, a fanfare for the final, a tense pad for the furious fans,
                  plinks for the eight coins, a button on the question.
  work/sfx.wav    bubbles under water, the stadium crowd, whooshes on place changes, stamps, card pops, coin flips and clinks,
                  a sizzle for the frying pan, camera flashes, a groan from the German fans, a cheer for Spain."""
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
ROOT_ = {"Dm": 38, "Bb": 34, "Gm": 43, "A7": 45, "D": 38, "G": 43}
TREM = lambda t: 1 + 0.2 * np.sin(TAU * 6.2 * t)  # musette beating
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




def horn(m, t, dur=1.2, note=33, gain=0.6):
    """a low ship horn (two detuned brass voices)"""
    for d_ in (0.0, 0.12):
        place(m, pn(brass(m2f(note + d_), dur, 0.8, rng(int(note * 10 + d_ * 100)), kind="horn"), 0.0), t, gain)


def batucada(m, r, t0, t1, gain=1.0):
    """a quick samba groove (surdo, caixa, tamborim, ganzá) from t0 to t1"""
    bpm = 104.0; b = 60.0 / bpm; s16 = b / 4
    t = t0; i = 0
    while t < t1:
        k = i % 16
        if k in (0, 8): place(m, kick(0.9 if k == 8 else 0.6, r), t, 0.8 * gain)
        if k in (3, 6, 10, 13): place(m, pn(snare(0.35, r, 0.12, snappy=0.8), -0.2), t, 0.55 * gain)
        if k in (0, 3, 6, 10, 12): place(m, pn(rim(0.5, r), 0.3), t, 0.5 * gain)
        place(m, pn(shaker(0.25 + 0.15 * (k % 2 == 0), r), 0.15), t, 0.45 * gain)
        t += s16; i += 1


def hop(m, t, up=True, gain=0.5):
    place(m, pn(slide_whistle(0.32, 700 if up else 1500, 1500 if up else 700, rng(int(t * 100))), 0.1), t, gain)


def build_music():
    r = rng(2010)
    m = np.zeros((2, N + SR))
    roll = lambda t0, t1, g=0.4: [place(m, pn(snare(v_, r, 0.12, snappy=0.7), -0.1), t_, g) for t_, v_ in snare_roll(t0, t1, 0.25, 0.75, r)]
    # ---- hook: hush + tiptoes; 8 JOGOS: a stab
    chord_pad(m, r, [50, 53, 57], 0.0, C["oito0"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    stab(m, r, [62, 66, 69, 74], C["oito0"], 1.0, 0.45, timp=38)
    # ---- they wanted to EAT him: the sneaky caper, a low stab
    caper(m, r, ST["comer"], ST["y2010"], ST["comer"], drums=False, gain=0.8)
    stab(m, r, [50, 53, 56], C["comer"], 0.9, 0.4, cym=False, timp=37)
    # ---- 2010, the aquarium: the bright caper
    caper(m, r, ST["y2010"], ST["teste"], ST["y2010"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- the test: tiptoes; the pick: a snare roll; VENCEDOR: a bright stab
    caper(m, r, ST["teste"], ST["abrisse"], ST["teste"], drums=False, gain=0.75)
    chord_pad(m, r, [50, 53, 57], ST["abrisse"], C["vencedor"], vel=0.3, warm=700)
    roll(ST["abrisse"] + 0.1, C["vencedor"] - 0.05)
    stab(m, r, [62, 66, 69, 74], C["vencedor"], 1.0, 0.4, timp=38)
    # ---- the betting pool: the bright caper with drums
    caper(m, r, ST["bolao"], ST["servia"], ST["bolao"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- Germany's DEFEAT to Serbia: a pad, a stab on DERROTA, a plink on the score
    chord_pad(m, r, [38, 44, 50], ST["servia"], ST["semifinal"], vel=0.34, warm=650)
    stab(m, r, [50, 53, 56, 62], C["derrota"], 0.95, 0.45, timp=37)
    for i, n in enumerate((74, 77)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 0.8), 0.2), C["servia"] + i * 0.15, 0.4)
    # ---- the semi-final: a tense pad and a long roll; ESPANHA: the big stab; DEU ESPANHA: a fanfare
    chord_pad(m, r, [38, 44, 50], ST["semifinal"], C["espanha7"], vel=0.38, warm=600, att=0.8)
    for k in range(4): place(m, timpani(m2f(38), 0.6, r, 0.6), ST["contra"] + 0.2 + k * 0.42, 0.5)
    roll(ST["escolheu"] + 0.05, C["espanha7"] - 0.05, 0.45)
    stab(m, r, [62, 66, 69, 74], C["espanha7"], 1.0, 0.5, timp=38)
    stab(m, r, [62, 66, 69, 74, 78], C["deu"], 0.9, 0.4, cym=True)
    # ---- the furious fans: the minor caper doubled, low stabs
    caper(m, r, ST["furiosos"], ST["protecao"], ST["furiosos"], gain=0.85, double=True)
    stab(m, r, [50, 53, 56], C["furiosos"], 0.95, 0.4, cym=False, timp=37)
    # ---- PROTEÇÃO: the bright caper, a stab
    caper(m, r, ST["protecao"], ST["final"], ST["protecao"], prog=MAJ, tunes=TUNE_MAJ, drums=False, gain=0.8)
    stab(m, r, [62, 66, 69, 74], C["protecao"], 0.95, 0.4, timp=38)
    # ---- the final: a roll; CAMPEÃ: the fanfare; 8 EM 8: a stab and sparkles
    chord_pad(m, r, [50, 53, 57], ST["final"], C["cravou"] + 0.3, vel=0.3, warm=700)
    roll(ST["final"] + 0.1, C["cravou"] - 0.05, 0.42)
    stab(m, r, [62, 66, 69, 74], C["cravou"], 0.9, 0.35, cym=False)
    caper(m, r, ST["campea"], ST["detalhe"], ST["campea"], prog=MAJ, tunes=TUNE_MAJ, gain=0.95)
    stab(m, r, [62, 66, 69, 74, 78], C["campea"], 1.0, 0.45, timp=38)
    stab(m, r, [62, 66, 69, 74], C["oito11"], 1.0, 0.45, timp=38)
    for i, n in enumerate((81, 85, 88)): place(m, pn(glock(m2f(n), 0.4, rng(300 + i), 0.6), 0.2), C["oito11"] + 0.15 + i * 0.1, 0.4)
    # ---- the catch: hush; the coin: tiptoes; the eight coins: rising plinks; 1 EM 256: a stab
    chord_pad(m, r, [50, 53, 57], ST["detalhe"], ST["grade"], vel=0.3, warm=700)
    tiptoe(m, ST["moeda"] + 0.1, (45, 50, 52, 57), 0.3, 0.45)
    for i in range(8): place(m, pn(glock(m2f(74 + [0, 2, 4, 5, 7, 9, 11, 12][i]), 0.4, rng(600 + i), 0.5), (i % 3 - 1) * 0.3), C["seguidas"] - 0.1 + i * 0.16, 0.32)
    stab(m, r, [50, 53, 56, 62], C["n256"], 1.0, 0.45, timp=37)
    # ---- 256 animals: a pad; the winner: a sparkle; famous: the fanfare
    chord_pad(m, r, [50, 53, 57], ST["grade"], ST["famoso"], vel=0.3, warm=800)
    for i, n in enumerate((81, 85, 88, 93)): place(m, pn(glock(m2f(n), 0.4, rng(700 + i), 0.6), 0.2), C["tudo"] + i * 0.08, 0.4)
    caper(m, r, ST["famoso"], ST["vidente"], ST["famoso"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- psychic? NO: a stab; lucky? VERY: the bright stab
    chord_pad(m, r, [50, 53, 57], ST["vidente"], C["nao"], vel=0.3, warm=700)
    stab(m, r, [50, 53, 56], C["nao"], 0.95, 0.4, cym=True, timp=37)
    chord_pad(m, r, [50, 54, 57], C["nao"] + 0.3, ST["voce"], vel=0.28, warm=900)
    stab(m, r, [62, 66, 69, 74], C["muito"], 1.0, 0.45, timp=38)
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


def sizzle(r, d=0.9):
    t = tt(d); nz = r.standard_normal(len(t)) * (0.6 + 0.4 * (r.random(len(t)) > 0.97))
    env = np.clip(t / 0.05, 0, 1) * np.exp(-t / 0.5)
    return hp(nz, 3000) * env * 0.4


def click(r):
    t = tt(0.08); return hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.01) * 0.8


def build_sfx():
    r = rng(62)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts, sets, names = C["cuts"], C["sets"], C["names"]
    for k in range(1, len(cuts)):
        if sets[k] != sets[k - 1]: P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    for k in range(len(cuts)):
        a, b = cuts[k], cuts[k + 1] if k + 1 < len(cuts) else DUR
        if sets[k] == "fundo": P(G.bubbles(b - a + 0.2, r, 6, f_lo=250, f_hi=1500), a, 0.26); P(lp(r.standard_normal(ns(b - a + 0.2)), 300) * 0.25, a, 0.4)
        if sets[k] == "estadio": P(crowd_bed(b - a + 0.2, r, voices=10), a, 0.22)
    # hook: shh; 8 JOGOS: the stamp
    P(shh(r), C["psiu"] + 0.02, 0.5); P(stamp_thunk(r), C["oito0"], 0.85)
    # EAT: the pan sizzles, the sushi pops
    P(pop(r, 1000), C["comer"], 0.45); P(sizzle(r), C["comer"] + 0.05, 0.4); P(pop(r, 1300), C["comer"] + 0.3, 0.4)
    # 2010, the tag, the flag
    P(pop(r, 1200), C["y2010"], 0.45); P(pop(r, 1100), C["paul"], 0.45); P(pop(r, 1000), C["alemanha2"], 0.4); P(G.flag_flutter(0.6, r), C["alemanha2"], 0.25)
    # the boxes sink (bloops), the mussel, the flags
    P(G.bubbles(0.6, r, 18, f_lo=400, f_hi=1800), C["caixas"] - 0.2, 0.4); P(G.bubbles(0.6, r, 18, f_lo=400, f_hi=1800), C["caixas"] + 0.05, 0.35)
    P(pop(r, 1600), C["mexilhao"], 0.4); P(pop(r, 1000), C["bandeira"], 0.4); P(pop(r, 1200), C["bandeira"] + 0.25, 0.4)
    # the lid opens; VENCEDOR: the stamp
    P(pop(r, 700), C["primeiro"], 0.4); P(stamp_thunk(r), C["vencedor"], 0.85)
    # the slip; the score
    P(page_flip(r), C["bolao5"], 0.5); P(pop(r, 1100), C["derrota"] + 0.2, 0.4); P(pop(r, 1200), C["servia"], 0.45)
    # SEMIFINAL: the title; the flags; ESPANHA: the stamp; DEU: the score
    P(pop(r, 1100), C["semi"], 0.45); P(pop(r, 1300), C["contra"] + 0.2, 0.35); P(stamp_thunk(r), C["espanha7"], 0.85); P(pop(r, 1200), C["deu"], 0.45)
    # the furious fans: a groan; the pan: a sizzle; the sushi: a pop
    P(groan(r, 6, 0.9), C["furiosos"], 0.4); P(pop(r, 1000), C["fritar"], 0.4); P(sizzle(r), C["fritar"] + 0.05, 0.4); P(pop(r, 1300), C["sushi"], 0.45)
    # PROTEÇÃO: the flag, the stamp
    P(pop(r, 1000), C["governo"], 0.4); P(stamp_thunk(r), C["protecao"], 0.85)
    # the final: the title, the lid; CAMPEÃ: the cheer and confetti; 8 EM 8: the stamp
    P(pop(r, 1100), ST["final"] + 0.1, 0.4); P(pop(r, 700), C["cravou"], 0.4)
    P(cheer(1.5, r, people=24), C["campea"] - 0.1, 0.45); P(popper(r), ST["campea"] + 0.05, 0.4); P(stamp_thunk(r), C["oito11"], 0.85)
    # the catch: the magnifier; the coin flips (clinks), eight coins land, 1 EM 256
    P(pop(r, 1500), C["detalhe"], 0.4)
    t_ = ST["moeda"] + 0.05
    while t_ < C["seguidas"] - 0.1: P(G.clink(r), t_, 0.25, 0.1 * np.sin(t_ * 7)); t_ += 0.2
    for i in range(8): P(G.clink(r), C["seguidas"] - 0.1 + i * 0.16, 0.3, (i % 3 - 1) * 0.3)
    P(stamp_thunk(r), C["n256"], 0.8)
    # the grid: the page; the winner: a ting; famous: camera flashes
    P(page_flip(r), ST["grade"] + 0.05, 0.6); P(ting(r, [88, 93], 0.5, 0.08), C["tudo"], 0.4)
    for i in range(4): P(click(r), ST["famoso"] + 0.2 + i * 0.37, 0.5, (i % 2) * 0.6 - 0.3); P(pop(r, 2200), ST["famoso"] + 0.22 + i * 0.37, 0.25)
    # VIDENTE: the ribbon; NÃO: the stamp; SORTUDO: the stamp
    P(pop(r, 1100), C["vidente"], 0.45); P(stamp_thunk(r), C["nao"], 0.85); P(stamp_thunk(r), C["muito"], 0.85)
    # the question: the octopus pops, the comment
    P(pop(r, 1300), C["apostaria"], 0.4); P(pop(r, 900), C["voce15"] + 0.1, 0.45)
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
