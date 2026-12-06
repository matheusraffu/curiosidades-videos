#!/usr/bin/env python3
"""Stems for "O vira-lata da Copa" (Viña del Mar, 1962) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, the swing caper for the story, stabs on the stamps, a fanfare for the final
                  and for the champions, a tense pad for the fight and for the doubt, a march for the police escort, a
                  music-box question, a button on the comment.
  work/sfx.wav    whooshes on place changes, the stadium crowd (murmur, cheers on goals), the referee's whistle, ball kicks,
                  the coin, pages and stamps, footsteps of the escort, a ship's horn, pops."""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
from lib149 import (kick, rim, tick, ting, pop, poof, stamp_thunk, paper_rip, page_flip, scribble, gavel, gulp, crowd_bed,
                    slide_whistle, impact, gasp, groan, cheer, glass, popper, shaker, clap, ref_whistle, ball_kick, net_swish)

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


def march(m, r, t0, t1, gain=1.0):
    """a military snare march (2/4) from t0 to t1 with a bass drum on the beat"""
    b = 60.0 / 112.0; t = t0; i = 0
    while t < t1:
        k = i % 8
        if k in (0, 4): place(m, kick(0.7, r), t, 0.6 * gain)
        if k in (2, 6): place(m, pn(snare(0.6, r, 0.16, snappy=0.9), -0.1), t, 0.55 * gain)
        if k in (3, 7): place(m, pn(snare(0.35, r, 0.12, snappy=0.9), -0.1), t, 0.45 * gain)
        if k == 7: place(m, pn(snare(0.3, r, 0.1, snappy=0.9), -0.1), t + b / 4, 0.4 * gain)
        t += b / 2; i += 1


def fanfare(m, r, t0, notes=((62, 0.18), (66, 0.18), (69, 0.18), (74, 0.6)), gain=0.6):
    t = t0
    for n, d in notes:
        place(m, pn(brass(m2f(n), d, 0.8, rng(int(n) + 7), kind="stab"), 0.1), t, gain); t += d * 0.9


def sad_trombone(m, r, t0):
    for i, (n, d) in enumerate([(55, 0.32), (54, 0.32), (53, 0.32), (52, 1.0)]):
        y = brass(m2f(n), d, 0.75, rng(40 + i), kind="horn", scoop=-30, fall=(-1.5 if i == 3 else 0))
        if i == 3: y *= 1 + 0.25 * np.sin(TAU * 5.5 * np.arange(len(y)) / SR)
        place(m, pn(y, 0.1), t0 + i * 0.36, 0.65)


def zoom(m, r, t, up=True, gain=0.45, d=0.32):
    place(m, pn(slide_whistle(d, 700 if up else 1500, 1500 if up else 700, rng(int(t * 100))), 0.1), t, gain)



# ================================================================================ SFX
def shh(r, d=0.55):
    t = tt(d); nz = r.standard_normal(len(t))
    env = np.clip(t / 0.08, 0, 1) * np.exp(-np.clip(t - 0.25, 0, None) / 0.12)
    return bp(nz, 2400, 7500, 2) * env * 0.5


def burst(r, n=8, rate=11.0):
    """a cartoon machine-gun burst: n short cracks with a low thump each"""
    d = n / rate + 0.3; y = np.zeros(ns(d))
    for i in range(n):
        t = tt(0.09); c = hp(r.standard_normal(len(t)), 1200) * np.exp(-t / 0.012) + 0.8 * np.sin(TAU * 90 * t) * np.exp(-t / 0.03)
        a = ns(i / rate); y[a:a + len(c)] += c[: len(y) - a] * (0.85 + 0.15 * r.random())
    return lp(y, 6000) * 0.6


def clunk(r):
    t = tt(0.25); return (lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.05) + 0.6 * np.sin(TAU * 140 * t) * np.exp(-t / 0.06)) * 0.8


def hiss(r, d=0.9):
    t = tt(d); return hp(r.standard_normal(len(t)), 3000) * np.clip(t / 0.05, 0, 1) * np.exp(-t / 0.4) * 0.35


def engine(r, d=2.0, f=42.0):
    """an old truck engine: a low pulsing saw with a little rattle"""
    t = tt(d); ph = np.cumsum(f * (1 + 0.05 * np.sin(TAU * 1.3 * t))) / SR
    y = (2 * (ph % 1.0) - 1) * (0.7 + 0.3 * np.sin(TAU * f / 2 * t))
    y = lp(y, 500) + 0.15 * bp(r.standard_normal(len(t)), 800, 2500, 2) * (0.5 + 0.5 * np.sin(TAU * 7 * t))
    return y * np.clip(t / 0.15, 0, 1) * np.clip((d - t) / 0.2, 0, 1) * 0.5


def thumps(r, d=1.0, rate=6.0):
    """running emu feet: soft low thumps"""
    y = np.zeros(ns(d + 0.2)); t = 0.0
    while t < d:
        k = kick(0.35, r, 0.12); a = ns(t); y[a:a + len(k)] += k[: len(y) - a] * (0.7 + 0.3 * r.random()); t += 1.0 / rate * (0.85 + 0.3 * r.random())
    return lp(y, 400)


def boing(r, f0=300, f1=700, d=0.22):
    t = tt(d); f = f0 + (f1 - f0) * np.clip(t / d, 0, 1); ph = np.cumsum(f) / SR
    return np.sin(TAU * ph) * (1 + 0.5 * np.sin(TAU * 18 * t)) * np.exp(-t / 0.12) * 0.4


def horn(r, d=1.4):
    t = tt(d); f = 110
    y = sum(np.sin(TAU * f * k * t + 0.3 * k) / k for k in range(1, 7)) * np.clip(t / 0.1, 0, 1) * np.clip((d - t) / 0.3, 0, 1)
    return lp(y, 900) * 0.45



def build_music():
    r = rng(1962)
    m = np.zeros((2, N + SR))
    roll = lambda t0, t1, g=0.4: [place(m, pn(snare(v_, r, 0.12, snappy=0.7), -0.1), t_, g) for t_, v_ in snare_roll(t0, t1, 0.25, 0.75, r)]
    # ---- hook: hush + tiptoes; the caper creeps in; XIXI: a stab
    chord_pad(m, r, [50, 53, 57], 0.0, ST["hookB"] + 0.3, vel=0.33, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    caper(m, r, ST["hookB"] + 0.05, C["xixi0"], ST["hookB"] + 0.05, gain=0.7)
    stab(m, r, [50, 53, 57, 62], C["xixi0"], 1.0, 0.42, timp=38)
    # ---- the house: a music-box question
    place(m, pn(musicbox(m2f(76), 0.5, rng(9), 1.2), 0.15), C["craque"], 0.45)
    place(m, pn(musicbox(m2f(79), 0.5, rng(10), 1.2), 0.15), C["craque"] + 0.25, 0.4)
    # ---- Chile 1962: fanfare; the quarter-final: the caper, stabs on the flags
    fanfare(m, r, C["chile"], gain=0.55)
    stab(m, r, [62, 66, 69], C["y1962"], 0.9, 0.3, cym=True)
    caper(m, r, ST["quartas"], ST["pele"], ST["quartas"], gain=0.85)
    stab(m, r, [62, 66, 69], C["brasil2"], 0.85, 0.28, cym=False)
    stab(m, r, [50, 53, 57, 62], C["ing2"], 0.9, 0.35, timp=38)
    # ---- no Pelé: a sad pad and a minor stab; Garrincha: the caper back, a sparkle
    chord_pad(m, r, [50, 53, 57], ST["pele"], ST["garrincha"] + 0.2, vel=0.3, warm=650)
    stab(m, r, [50, 53, 56], C["machucado"] + 0.15, 0.85, 0.35, cym=False, timp=37)
    caper(m, r, ST["garrincha"], ST["entra"] + 0.5, ST["garrincha"], gain=0.8)
    sparkle(m, C["gar3"], (79, 83, 86), 0.1, 0.4, 30)
    # ---- the stray runs in: a stab; the chase (double-time) until "nada": the sad trombone
    stab(m, r, [50, 53, 57, 62], C["cachorro4"], 0.95, 0.4, timp=38)
    caper(m, r, C["cachorro4"] + 0.3, C["nada"], C["cachorro4"] + 0.3, gain=0.9, double=True)
    stab(m, r, [62, 66, 69], C["tudo"], 0.85, 0.28, cym=True)
    sad_trombone(m, r, C["nada"] - 0.05)
    # ---- the World Cup stopped: a tense pad; PARADA: a stab; the stray: a sparkle
    chord_pad(m, r, [50, 53, 57, 60], ST["imagina"] + 0.3, ST["quatro"] + 0.2, vel=0.3, warm=750)
    stab(m, r, [50, 53, 57, 62], C["parada"], 0.95, 0.4, timp=38)
    sparkle(m, C["vira6"], (81, 85, 88), 0.09, 0.4, 35)
    # ---- on all fours: tiptoes; he grabs it: a fanfare
    tiptoe(m, ST["quatro"] + 0.2, (45, 50, 52, 57), 0.38, 0.55)
    stab(m, r, [62, 66, 69], C["quatro"], 0.85, 0.3, cym=True)
    fanfare(m, r, C["agarra"], gain=0.55)
    # ---- it gets worse: a held pad and a zoom; XIXI: the big stab; the sad trombone
    chord_pad(m, r, [49, 52, 56], ST["piora"], ST["xixi"] + 0.3, vel=0.32, warm=700)
    zoom(m, r, C["piora"], up=True)
    stab(m, r, [50, 53, 57, 62], C["xixi9"], 1.0, 0.45, timp=38)
    sad_trombone(m, r, C["inteirinha"] - 0.05)
    # ---- no spare shirt: a stab; he plays on, stinking: the caper (double) to the joke
    stab(m, r, [50, 53, 56], C["reserva"], 0.85, 0.32, cym=False)
    caper(m, r, ST["fedendo"], ST["detalhe"], ST["fedendo"], gain=0.85, double=True)
    stab(m, r, [62, 66, 69], C["fedendo"], 0.85, 0.3, cym=True)
    sparkle(m, C["longe"], (79, 83, 86), 0.1, 0.35, 45)
    # ---- the catch: a pad; 3 a 1: the band, a fanfare; 2 goals: a stab
    chord_pad(m, r, [50, 53, 57], ST["detalhe"], ST["placar"] + 0.2, vel=0.3, warm=700)
    caper(m, r, ST["placar"], ST["eoCao"], ST["placar"], gain=0.9, prog=["D", "G", "A7", "D"], tunes=TUNE_MAJ)
    fanfare(m, r, C["tres"], gain=0.6)
    stab(m, r, [62, 66, 69, 74], C["dois"], 0.9, 0.35, timp=38)
    # ---- and the dog? a music box; the raffle: a snare roll, GANHOU: a stab and sparkle
    place(m, pn(musicbox(m2f(76), 0.5, rng(19), 1.2), 0.15), C["cachorro14"], 0.45)
    place(m, pn(musicbox(m2f(81), 0.5, rng(20), 1.2), 0.15), C["cachorro14"] + 0.25, 0.4)
    roll(C["sorteado"], C["gar14"], 0.45)
    stab(m, r, [62, 66, 69, 74], C["gar14"], 0.95, 0.4, timp=38)
    sparkle(m, C["gar14"] + 0.3, (81, 85, 88), 0.09, 0.4, 50)
    # ---- the name: the caper, warm; BI: a sparkle; a week later: a pad; champions: fanfare
    caper(m, r, ST["nome"], ST["semana"], ST["nome"], gain=0.6, drums=False, prog=["D", "G", "A7", "D"], tunes=TUNE_MAJ)
    sparkle(m, C["bi"], (79, 83, 86, 91), 0.08, 0.45, 60)
    chord_pad(m, r, [50, 54, 57], ST["semana"], ST["taca"] + 0.3, vel=0.32, warm=900)
    fanfare(m, r, C["campeao16"], notes=((62, 0.18), (66, 0.18), (69, 0.18), (74, 0.7)), gain=0.65)
    sparkle(m, C["campeao16"] + 0.5, (81, 85, 88), 0.09, 0.4, 70)
    # ---- the question: the caper, softly; the button
    caper(m, r, ST["voce"], DUR, ST["voce"], gain=0.6, drums=False)
    end = C["comenta"] + 0.2
    for i, n in enumerate((62, 65, 69, 74)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 1.2), 0.2), end + i * 0.06, 0.55)
    place(m, pluck(m2f(38), 0.9, rng(3), dur=0.6, bright=0.2), end, 0.8)
    return fades(m[:, :N], 0.004, 0.25)


# ================================================================================ SFX
def trickle(r, d=0.9):
    """a thin stream of water: band-passed noise with a wobble"""
    t = tt(d); y = bp(r.standard_normal(len(t)), 1500, 3600) * (0.6 + 0.4 * np.sin(TAU * 9 * t))
    return y * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.2)


def build_sfx():
    r = rng(1963)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts, sets, names = C["cuts"], C["sets"], C["names"]
    for k in range(1, len(cuts)):
        if sets[k] != sets[k - 1]: P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    for k in range(len(cuts)):
        a, b = cuts[k], cuts[k + 1] if k + 1 < len(cuts) else DUR
        d = b - a + 0.15
        if sets[k] == "estadio": P(crowd_bed(d, r), a, 0.3)
        if sets[k] == "cidade": P(G.breeze(d, r, level=0.4), a, 0.15)
    # hook: shh; XIXI: the stream, the stamp, the crowd laughs
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(trickle(r, 0.9), C["xixi0"], 0.35); P(stamp_thunk(r), C["xixi0"], 0.85); P(cheer(1.4, r), C["xixi0"] + 0.2, 0.3)
    # the house: a pop; Chile: flag, pop, cheer; the quarter-final: flags, pop
    P(pop(r, 1100), C["craque"], 0.4); P(G.flag_flutter(0.9, r), C["brasil1"], 0.3)
    P(G.flag_flutter(1.0, r), C["chile"], 0.3); P(pop(r, 1000), C["y1962"], 0.45); P(cheer(1.4, r), ST["chile"] + 0.3, 0.3)
    P(G.flag_flutter(0.8, r), C["brasil2"], 0.3); P(G.flag_flutter(0.8, r), C["ing2"], 0.3); P(pop(r, 900), C["ing2"] + 0.1, 0.4)
    # no Pelé: the stamp; Garrincha: a kick, the name
    P(stamp_thunk(r), C["machucado"] + 0.15, 0.7); P(ball_kick(r), ST["garrincha"] + 0.3, 0.4); P(pop(r, 1100), C["gar3"], 0.4)
    # the stray: a gasp, paws, the stamp; the whistle
    P(gasp(r), C["repente"], 0.35)
    for i in range(14): P(tick(r), C["entra"] + i * 0.11, 0.22, 0.3 - i * 0.04)
    P(stamp_thunk(r), C["cachorro4"], 0.8); P(cheer(1.5, r), C["cachorro4"] + 0.1, 0.35)
    P(ref_whistle(1.0, r), ST["juiz"] + 0.08, 0.5); P(stamp_thunk(r), C["tudo"], 0.75)
    # the keeper dives; Garrincha grabs air: whooshes, paws, a poof and a boing
    P(G.whoosh(0.4, r, peak=0.3), C["pegar"] - 0.1, 0.4)
    for i in range(10): P(tick(r), ST["goleiro"] + 0.25 + i * 0.1, 0.2, -0.4 + i * 0.08)
    P(G.whoosh(0.4, r, peak=0.3), C["gar5"], 0.4)
    for i in range(10): P(tick(r), ST["garTenta"] + 0.3 + i * 0.1, 0.2, 0.4 - i * 0.08)
    P(poof(r), C["nada"] - 0.1, 0.5); P(boing(r), C["nada"], 0.35)
    # the stopped World Cup: the crowd laughs; PARADA: the stamp; the stray: a pop
    P(cheer(2.0, r), ST["imagina"] + 0.4, 0.25); P(stamp_thunk(r), C["parada"], 0.8); P(pop(r, 1300), C["vira6"], 0.4); P(boing(r, 400, 900), C["vira6"] + 0.2, 0.3)
    # on all fours: the stamp; he grabs it: the crowd cheers, a ting
    P(stamp_thunk(r), C["quatro"], 0.7); P(cheer(1.6, r, people=40), C["agarra"], 0.45); P(ting(r, [88, 93], 0.45, 0.06), C["agarra"], 0.35)
    # XIXI: the stream, the stamp, a gasp; inteirinha: a groan
    P(trickle(r, 1.4), C["xixi9"], 0.4); P(stamp_thunk(r), C["xixi9"], 0.85); P(gasp(r), C["xixi9"] + 0.15, 0.4)
    P(cheer(1.8, r, people=40), C["xixi9"] + 0.3, 0.4); P(groan(r), C["inteirinha"], 0.4)
    # no spare shirt: the stamp; he plays on: steps, kicks; FEDENDO: the stamp
    P(stamp_thunk(r), C["reserva"] + 0.1, 0.7)
    for i in range(int((ST["brincou"] - ST["fedendo"]) / 0.27)): P(G.stroll_step(r, 0.6), ST["fedendo"] + 0.1 + i * 0.27, 0.28, (i % 2) * 0.3 - 0.15)
    P(ball_kick(r), ST["fedendo"] + 0.4, 0.35); P(ball_kick(r), ST["fedendo"] + 1.5, 0.35); P(stamp_thunk(r), C["fedendo"], 0.7)
    # the joke: the bubble; the defenders step back
    P(pop(r, 1000), C["brincou"] + 0.1, 0.4); P(boing(r, 500, 250), C["longe"] - 0.2, 0.3)
    # the catch: the magnifier; 3 a 1: the crowd erupts; 2 goals: cheer + popper
    P(pop(r, 1500), C["detalhe"], 0.4)
    P(cheer(2.5, r, people=40), C["tres"], 0.6); P(pop(r, 1000), C["tres"], 0.4)
    P(cheer(1.4, r, people=40), C["dois"], 0.45); P(popper(r), C["dois"] + 0.1, 0.4)
    # and the dog? a pop; the raffle: slips, GANHOU: popper and claps
    P(pop(r, 1200), C["cachorro14"], 0.4)
    for i in range(3): P(page_flip(r), ST["sorteio"] + 0.15 + i * 0.3, 0.35, (i - 1) * 0.4)
    P(popper(r), C["gar14"], 0.45)
    for i in range(8): P(clap(0.5 + 0.1 * (i % 3), r), C["gar14"] + 0.1 + i * 0.14 + 0.02 * (i % 2), 0.3, (i % 3 - 1) * 0.3)
    # the name: a ting on BI, a pop on the tag
    P(ting(r, [88, 93], 0.45, 0.06), C["bi"], 0.45); P(pop(r, 1000), C["bicampeao"], 0.4)
    # a week later: the calendar page; champions: cheer + popper
    P(page_flip(r), C["semana"], 0.5); P(cheer(2.2, r, people=40), C["campeao16"], 0.55); P(popper(r), C["campeao16"] + 0.1, 0.4)
    # the question: the comment
    P(pop(r, 900), C["voce"] + 0.1, 0.45)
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
