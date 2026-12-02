#!/usr/bin/env python3
"""Stems for "O Pelé parou uma guerra?" (Nigeria, 1969) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, a stab on PAROU, a war pad with timpani and a snare roll for the front,
                  the bright caper for Santos and the King, stabs on 48 HORAS and the goal, tiptoes for the research, a soft pad
                  for the quote, the light caper for the legend going round the world, a stab on MITO, a button on the question.
  work/sfx.wav    birds and a breeze at the front, the stadium crowd (cheers on the goal), flags flapping, the shh, whooshes
                  on place changes, stamps, card pops, page flips, a whistle, the kick and the net, the radio, the globe."""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
from lib149 import (kick, rim, tick, ting, pop, poof, stamp_thunk, paper_rip, page_flip, scribble, gavel, gulp,
                    slide_whistle, impact, gasp, groan, cheer, glass, popper, ref_whistle, crowd_bed, ball_kick, net_swish)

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
PLACE = {"hookA": "frente", "hookB": "estadio", "problema": "mesa", "y1969": "frente", "nigeria": "mesa", "governo": "frente", "biafra": "frente",
         "regiao": "mesa", "santos": "estadio", "turne": "estadio", "lenda": "frente", "horas": "frente", "rei": "estadio", "imagina": "frente",
         "estadio": "estadio", "jogo": "estadio", "lagos": "estadio", "gols": "estadio", "detalhe": "mesa", "jornais": "mesa", "tregua": "mesa",
         "piora": "frente", "autobio": "mesa", "naocita": "mesa", "decadas": "mesa", "citacao": "mesa", "mundo": "mesa", "reiParou": "estadio",
         "provavelmente": "frente", "voce": "estadio"}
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
    r = rng(1969)
    m = np.zeros((2, N + SR))
    # ---- hook: hush + tiptoes; PAROU: a stab; the problem: a question in the vibes
    chord_pad(m, r, [50, 53, 57], 0.0, C["parou0"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    stab(m, r, [62, 65, 69, 74], C["parou0"], 1.0, 0.45, timp=38)
    chord_pad(m, r, [50, 53, 57], ST["problema"], ST["y1969"], vel=0.3, warm=700)
    for i, n in enumerate((69, 70, 74)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 0.8), 0.2), C["problema"] + i * 0.18, 0.45)
    # ---- 1969, the civil war: a dark pad, a snare roll, timpani; GUERRA: a stab
    chord_pad(m, r, [38, 41, 45], ST["y1969"], ST["santos"], vel=0.36, warm=600)
    place(m, pn(snare_roll(0.0, C["guerra2"] - ST["y1969"], 0.1, 0.5, r), -0.1), ST["y1969"], 0.4)
    stab(m, r, [50, 53, 57, 62], C["guerra2"], 1.0, 0.45, timp=38)
    for t in (C["governo"], C["biafra"]): place(m, timpani(m2f(38), 0.7, r, 1.4), t, 0.6)
    for i, n in enumerate((57, 60, 62)): place(m, pn(brass(m2f(n), 0.5, 0.6, rng(n), kind="horn"), 0.1), C["pais"] + i * 0.2, 0.4)
    # ---- Santos arrives: the bright caper (double time, a samba lilt) through the tour
    caper(m, r, ST["santos"], ST["lenda"], ST["santos"], prog=MAJ, tunes=TUNE_MAJ, double=True, gain=0.95)
    # ---- the legend: a glock shimmer; 48 HORAS: a stab; the King: the bright caper
    chord_pad(m, r, [50, 54, 57, 62], ST["lenda"], ST["rei"], vel=0.3, warm=1000, att=0.6)
    for i, n in enumerate((79, 83, 86, 91)): place(m, pn(glock(m2f(n), 0.45, rng(700 + i), 0.9), 0.2 * (-1) ** i), C["lenda"] + i * 0.12, 0.35)
    stab(m, r, [62, 66, 69, 74], C["quarenta"], 1.0, 0.42, timp=38)
    caper(m, r, ST["rei"], ST["jogo"], ST["rei"], prog=MAJ, tunes=TUNE_MAJ, gain=0.95)
    # ---- the match: a drum roll to 2x2, a big stab on the goal
    place(m, pn(snare_roll(0.0, C["dois8"] - ST["jogo"], 0.15, 0.6, r), -0.1), ST["jogo"], 0.45)
    stab(m, r, [62, 66, 69, 74], C["dois8"], 0.9, 0.36, timp=None)
    stab(m, r, [62, 66, 69, 74, 78], C["goal1"], 1.0, 0.5, timp=38)
    # ---- the catch: hush and tiptoes through the papers; NADA: a stab
    chord_pad(m, r, [50, 53, 57], ST["detalhe"], C["uma"], vel=0.3, warm=700)
    tiptoe(m, ST["detalhe"] + 0.15, (45, 48, 50), 0.3, 0.5)
    tiptoe(m, ST["jornais"] + 0.2, (45, 48, 50, 52, 53, 52), 0.42, 0.5)
    stab(m, r, [61, 64, 67, 70], C["uma"], 1.0, 0.42, timp=37)
    # ---- it gets worse: a stab; the autobiography: tiptoes; NEM CITA: a stab
    stab(m, r, [62, 65, 68, 74], C["piora"], 0.95, 0.4, timp=38)
    chord_pad(m, r, [50, 53, 57], ST["autobio"], ST["decadas"], vel=0.28, warm=700)
    tiptoe(m, ST["autobio"] + 0.2, (45, 48, 50, 48), 0.36, 0.5)
    stab(m, r, [50, 53, 57], C["cita"], 0.9, 0.36, cym=False, timp=38)
    # ---- decades later, the quote: a soft pad, vibes
    chord_pad(m, r, [50, 55, 59, 62], ST["decadas"], ST["mundo"], vel=0.3, warm=900, att=0.8)
    for i, n in enumerate((74, 71, 69, 67)): place(m, pn(vibes(m2f(n), 0.4, rng(n + 5), 1.0), 0.25), C["certeza"] + i * 0.3, 0.4)
    # ---- the legend goes round the world: the light caper (no drums)
    caper(m, r, ST["mundo"], ST["reiParou"], ST["mundo"], prog=MAJ, tunes=TUNE_MAJ, drums=False, gain=0.9)
    # ---- the King stopped many things: a warm swell; MITO: a stab
    chord_pad(m, r, [50, 54, 57, 62], ST["reiParou"], C["nao15"], vel=0.32, warm=1000, att=0.6)
    stab(m, r, [50, 53, 57, 62], C["nao15"], 1.0, 0.45, timp=38)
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
    for k, n in enumerate(NAMES):
        a, b, pl = cuts[k], END[n], PLACE[n]
        if pl == "frente":
            P(G.bird_chirps(b - a + 0.2, r, density=0.35), a, 0.18, 0.3); P(G.breeze(b - a + 0.2, r, level=0.8), a, 0.2)
            P(G.flag_flutter(b - a + 0.2, r), a, 0.12)
        elif pl == "estadio":
            P(crowd_bed(b - a + 0.2, r, 12), a, 0.3)
    # hook: shh, the stamp, the crown
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(pop(r, 1500), C["pele0"], 0.4); P(stamp_thunk(r), C["parou0"], 0.85); P(cheer(1.2, r, people=20), C["parou0"] + 0.1, 0.3)
    # the problem: the paper lands, the stamp
    P(page_flip(r), ST["problema"] + 0.05, 0.6); P(stamp_thunk(r), C["problema"], 0.75)
    # 1969, the map, GUERRA CIVIL
    P(pop(r, 1200), C["y1969"], 0.45); P(page_flip(r), ST["nigeria"] + 0.05, 0.6); P(stamp_thunk(r), C["guerra2"], 0.8)
    # the two sides: ribbons; the region colours in; the flag
    P(pop(r, 1100), C["governo"], 0.45); P(pop(r, 1000), C["biafra"], 0.45); P(scribble(0.8, r), C["regiao"], 0.3); P(pop(r, 1300), C["pais"], 0.4)
    # Santos arrives: footsteps, the title, the ribbon
    for i in range(int((END["santos"] - ST["santos"]) / 0.4)): P(G.stroll_step(r, 0.4), ST["santos"] + 0.1 + i * 0.4, 0.3, 0.1 * (-1) ** i)
    P(pop(r, 1100), C["santos"], 0.45); P(pop(r, 1200), C["turne"], 0.45)
    # the legend: the title; 48 HORAS: white flags, the stamp
    P(pop(r, 1000), C["lenda"], 0.45); P(G.flag_flutter(1.2, r), C["pararam"], 0.3); P(stamp_thunk(r), C["quarenta"], 0.85)
    # the King: kick-ups, the crown, cheers
    for i in range(int((END["rei"] - ST["rei"]) * 1.6)): P(ball_kick(r, 0.4), ST["rei"] + (i + 0.02) / 1.6, 0.3)
    P(ting(r, [86, 91], 0.45), C["rei6"], 0.4); P(cheer(1.4, r, people=24), C["rei6"], 0.3)
    # imagine you: the ribbon; the soldier in the stands: the crowd, the radio
    P(pop(r, 1300), C["voce7"], 0.4); P(cheer(1.8, r, people=24), C["largando"], 0.35); P(pop(r, 900), C["largando"], 0.4)
    # the match: the whistle, the check, the score flips, the goal
    P(ref_whistle(0.6, r), ST["jogo"] + 0.1, 0.4); P(pop(r, 1500), C["aconteceu"], 0.4)
    P(pop(r, 1100), C["lagos"], 0.45); P(tick(r), C["dois8"], 0.5); P(ting(r, [84], 0.4), C["dois8"], 0.35)
    P(ball_kick(r, 1.0), C["goal1"] - 0.45, 0.6); P(net_swish(r), C["goal1"], 0.55); P(cheer(2.0, r, people=36), C["goal1"] + 0.05, 0.5)
    # the papers: the magnifier, page flips, the highlighter, the stamp
    P(pop(r, 1500), C["detalhe"], 0.4)
    for t in (ST["jornais"] + 0.05, C["jornais"] - 0.1, C["dias"] - 0.2): P(page_flip(r), t, 0.6)
    P(scribble(1.2, r), C["dias"], 0.25); P(stamp_thunk(r), C["uma"], 0.85)
    # it gets worse: the stamp; the book lands; NEM CITA
    P(stamp_thunk(r), C["piora"], 0.8); P(G.push_thump(r), ST["autobio"] + 0.1, 0.5); P(page_flip(r), ST["autobio"] + 0.15, 0.4); P(stamp_thunk(r), C["cita"], 0.8)
    # decades later: the title; the quote
    P(pop(r, 1100), C["decadas"], 0.45); P(pop(r, 900), ST["citacao"] + 0.1, 0.45); P(scribble(1.0, r), ST["citacao"] + 0.3, 0.25)
    # round the world: papers spin in, the globe
    P(G.whoosh(0.3, r, peak=0.15), C["lenda14"], 0.35, -0.3); P(G.whoosh(0.3, r, peak=0.15), C["mundo"] - 0.25, 0.35, 0.3); P(pop(r, 1000), C["mundo"], 0.45)
    # the King stops the ball; MITO
    P(ball_kick(r, 0.5), ST["reiParou"] + 0.05, 0.4); P(ting(r, [86, 91], 0.45), C["rei15"], 0.35); P(stamp_thunk(r), C["nao15"], 0.85)
    # the question: the bubble, the comment pop
    P(pop(r, 1500), C["voce16"] + 0.1, 0.4); P(pop(r, 900), C["comenta"] - 0.25, 0.45)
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
