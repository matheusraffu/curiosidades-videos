#!/usr/bin/env python3
"""Stems for "A guerra dos emus" (Austrália, 1932) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, a snare march for the army, the bright caper for the emus, stabs on the
                  stamps, slide whistles for the sprints, a tense pad for the ambush, a sad trombone for the retreat, a fanfare
                  for EMUS 1 × 0, a button on the question.
  work/sfx.wav    whooshes on place changes, the outback breeze and birds, emu thumps, the fence crash, rabbit boings, cartoon
                  machine-gun bursts, the jam (click, clunk, hiss), the truck engine, poofs, a gavel, the parliament laughing."""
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


def build_music():
    r = rng(1932)
    m = np.zeros((2, N + SR))
    roll = lambda t0, t1, g=0.4: [place(m, pn(snare(v_, r, 0.12, snappy=0.7), -0.1), t_, g) for t_, v_ in snare_roll(t0, t1, 0.25, 0.75, r)]
    # ---- hook: hush + tiptoes; EXÉRCITO: a march hit; PÁSSAROS: a stab; GANHARAM: the bright stab and the caper
    chord_pad(m, r, [50, 53, 57], 0.0, C["exercito0"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    stab(m, r, [50, 53, 57, 62], C["exercito0"], 1.0, 0.4, timp=38)
    march(m, r, C["exercito0"] + 0.3, ST["ganharam"], 0.8)
    stab(m, r, [62, 65, 69], C["passaros0"], 0.85, 0.3, cym=False)
    stab(m, r, [62, 66, 69, 74, 78], C["ganharam"], 1.0, 0.45, timp=38)
    caper(m, r, ST["ganharam"] + 0.1, ST["mapa"], ST["ganharam"] + 0.1, prog=MAJ, tunes=TUNE_MAJ, gain=0.85)
    # ---- 1932, the farm: the bright caper; 20 MIL: a stab; the flock: the minor caper doubled
    caper(m, r, ST["mapa"], ST["vinte"], ST["mapa"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    stab(m, r, [50, 53, 57, 62], C["vinte"], 0.95, 0.4, timp=38)
    caper(m, r, ST["vinte"], ST["socorro"], ST["vinte"], gain=0.85, double=True)
    # ---- help! the government: a roll, EXÉRCITO: the stab; the troop and the guns: the snare march
    chord_pad(m, r, [38, 44, 50], ST["socorro"], C["exercito5"], vel=0.34, warm=650)
    roll(C["governo"], C["exercito5"] - 0.05, 0.4)
    stab(m, r, [50, 53, 57, 62], C["exercito5"], 1.0, 0.45, timp=38)
    march(m, r, ST["major"], ST["imagina"], 0.9)
    stab(m, r, [62, 65, 69, 74], C["dez6"], 0.95, 0.4, timp=38)
    # ---- imagine you: the march, quieter; TAMANHO: a stab
    march(m, r, ST["imagina"], ST["detalhe"], 0.6)
    stab(m, r, [50, 53, 56], C["tamanho"], 0.95, 0.4, cym=True, timp=37)
    # ---- the catch: tiptoes; the sprint: the bright caper with slide whistles; MUITO: zoom
    tiptoe(m, ST["detalhe"] + 0.1, (45, 50, 52), 0.3, 0.5)
    caper(m, r, ST["corre"], ST["emboscada"], ST["corre"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9, double=True)
    zoom(m, r, C["corre"]); zoom(m, r, C["muito"], True, 0.55, 0.45); zoom(m, r, C["espalham"], False); zoom(m, r, C["somem"] - 0.1, True)
    # ---- the ambush: a tense pad and timpani; TRAVOU: the stab and a falling whistle
    chord_pad(m, r, [38, 44, 50], ST["emboscada"], C["trava"] + 0.4, vel=0.38, warm=600, att=0.6)
    for k in range(4): place(m, timpani(m2f(38), 0.55, r, 0.6), ST["emboscada"] + 0.3 + k * 0.5, 0.45)
    stab(m, r, [50, 53, 56, 62], C["trava"], 1.0, 0.45, timp=37)
    zoom(m, r, C["trava"] + 0.15, False, 0.4)
    # ---- the truck: the doubled caper; it can't catch them: slide whistles
    caper(m, r, ST["caminhao"], ST["recua"], ST["caminhao"], gain=0.85, double=True)
    zoom(m, r, C["alcanca"], True, 0.5)
    # ---- six days: a sad pad; RECUA: the sad trombone
    chord_pad(m, r, [50, 53, 57], ST["recua"], ST["piora"] + 0.2, vel=0.3, warm=600)
    sad_trombone(m, r, C["recua"])
    # ---- it gets worse: a stab; back again: the march; 10 BALAS: the stab
    stab(m, r, [50, 53, 56], C["piora"], 0.95, 0.4, cym=True, timp=37)
    march(m, r, ST["voltam"], ST["tanques"], 0.8)
    stab(m, r, [50, 53, 57, 62], C["dez13"], 1.0, 0.42, timp=38)
    # ---- the major: a tense pad; TANQUES: the big low stab
    chord_pad(m, r, [38, 44, 50], ST["tanques"], ST["parlamento"], vel=0.34, warm=600)
    stab(m, r, [38, 41, 44, 50], C["tanques"], 1.0, 0.5, timp=33)
    # ---- parliament: the joke (the bright caper); the medal: a fanfare and sparkles
    caper(m, r, ST["parlamento"], ST["perdeu"], ST["parlamento"], prog=MAJ, tunes=TUNE_MAJ, gain=0.85)
    fanfare(m, r, C["emus15"])
    sparkle(m, C["emus15"] + 0.4, (81, 85, 88), 0.09, 0.4, 40)
    # ---- EMUS 1 x 0: the big fanfare and the bright caper
    stab(m, r, [62, 66, 69, 74, 78], C["guerra16"], 1.0, 0.45, timp=38)
    caper(m, r, C["guerra16"] + 0.3, ST["voce"], C["guerra16"] + 0.3, prog=MAJ, tunes=TUNE_MAJ, gain=0.85)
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


def build_sfx():
    r = rng(1933)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts, sets, names = C["cuts"], C["sets"], C["names"]
    for k in range(1, len(cuts)):
        if sets[k] != sets[k - 1]: P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    for k in range(len(cuts)):
        a, b = cuts[k], cuts[k + 1] if k + 1 < len(cuts) else DUR
        d = b - a + 0.2
        if sets[k] in ("fazenda", "frente"): P(G.breeze(d, r, level=0.5), a, 0.2); P(G.bird_chirps(d, r, density=0.4), a, 0.14)
    # hook: shh; EXÉRCITO: the stamp; the emu barges in
    P(shh(r), C["psiu"] + 0.02, 0.5); P(stamp_thunk(r), C["exercito0"], 0.85); P(thumps(r, 0.4), C["passaros0"] - 0.1, 0.5); P(pop(r, 900), C["passaros0"], 0.4)
    # GANHARAM: the stamp, hopping emus
    P(stamp_thunk(r), C["ganharam"], 0.85)
    for i in range(5): P(boing(r, 260, 520), C["ganharam"] + 0.15 + i * 0.22, 0.25, (i % 3 - 1) * 0.4)
    # the map: a page; 1932: the pop; the veteran: the medal, the tag; TRIGO: the ribbon
    P(page_flip(r), ST["mapa"] + 0.05, 0.6); P(pop(r, 1100), C["y1932"], 0.45)
    P(ting(r, [86, 90], 0.45, 0.07), C["soldados2"], 0.4); P(pop(r, 1000), C["soldados2"] + 0.2, 0.35); P(pop(r, 1200), C["trigo2"], 0.4)
    # 20 MIL: the title, the stampede
    P(pop(r, 1100), C["vinte"], 0.45); P(thumps(r, ST["comem"] - ST["vinte"], 9.0), ST["vinte"] + 0.1, 0.55)
    # eating (pecks); the fence: the crash; the rabbits: boings
    for i in range(4): P(tick(r), ST["comem"] + 0.15 + i * 0.35, 0.35)
    P(G.wood_crack(r), C["derrubam"], 0.6); P(G.timber_tear(r, 0.5), C["derrubam"] + 0.05, 0.4); P(stamp_thunk(r), C["derrubam"], 0.5)
    for i in range(5): P(boing(r, 420, 900, 0.18), C["coelhos"] - 0.3 + i * 0.22, 0.28, (i % 3 - 1) * 0.4)
    # help!; the government: the stamp
    P(pop(r, 900), C["socorro"], 0.4); P(stamp_thunk(r), C["exercito5"], 0.85)
    # the tags; the guns land on the desk; 10 MIL BALAS
    P(pop(r, 1100), C["major"], 0.4); P(pop(r, 1200), C["dois"], 0.4)
    P(clunk(r), C["duas"] + 0.2, 0.5); P(clunk(r), C["duas"] + 0.45, 0.5); P(stamp_thunk(r), C["dez6"], 0.8)
    # you: the arrow; the gun; TAMANHO: the stamp
    P(pop(r, 1300), C["voce7"], 0.4); P(clunk(r), C["metralhadora7"], 0.45); P(stamp_thunk(r), C["tamanho"], 0.85)
    # the catch: the magnifier; the sprint: thumps; MUITO: the stamp; the scatter: thumps and poofs
    P(pop(r, 1500), C["detalhe"], 0.4); P(thumps(r, ST["espalham"] - ST["corre"], 8.0), ST["corre"], 0.5)
    P(stamp_thunk(r), C["muito"], 0.85); P(thumps(r, 1.4, 10.0), C["espalham"], 0.45)
    for i in range(3): P(poof(r), C["somem"] + 0.05 * i, 0.35, (i - 1) * 0.5)
    # the ambush: MIL EMUS; the burst; TRAVOU: click, clunk, hiss
    P(pop(r, 1100), C["mil10"], 0.4); P(burst(r, 6), C["trava"] - 0.75, 0.55)
    P(tick(r), C["trava"] - 0.05, 0.6); P(clunk(r), C["trava"] + 0.02, 0.6); P(hiss(r), C["trava"] + 0.1, 0.4); P(stamp_thunk(r), C["trava"] + 0.05, 0.6)
    # the truck: the engine, bumps; the emus pull away
    P(engine(r, ST["recua"] - ST["caminhao"] + 0.2), ST["caminhao"], 0.55)
    for i in range(6): P(clunk(r), ST["caminhao"] + 0.3 + i * 0.42, 0.18)
    P(thumps(r, ST["recua"] - ST["alcanca"], 9.0), ST["alcanca"], 0.4); P(pop(r, 1000), C["caminhao11"], 0.35)
    # six days: the calendar; RECUA: the flag and the stamp
    P(page_flip(r), C["seis"], 0.5); P(G.flag_flutter(0.8, r), C["recua"] - 0.2, 0.3); P(stamp_thunk(r), C["recua"], 0.85)
    # back again: the bursts; 10 BALAS: the stamp
    P(burst(r, 10, 12.0), C["dez13"] - 0.3, 0.5); P(stamp_thunk(r), C["dez13"], 0.75)
    # the major: the bubble; TANQUES: the slam
    P(pop(r, 1000), C["enfrentam"], 0.4); P(impact(r), C["tanques"], 0.55)
    # parliament: laughter; the medal; the sparkle
    P(G.babble(1.6, r, 170, 1.0, rate=6.0), C["piada"], 0.35); P(G.applause(1.2, r, people=12), C["piada"] + 0.3, 0.2)
    P(pop(r, 1300), C["medalha"], 0.4); P(ting(r, [88, 93, 96], 0.5, 0.07), C["emus15"], 0.45)
    # EMUS 1 x 0: the stamp, hopping, a cheer
    P(stamp_thunk(r), C["guerra16"], 0.85)
    for i in range(5): P(boing(r, 260, 520), C["guerra16"] + 0.2 + i * 0.25, 0.22, (i % 3 - 1) * 0.4)
    # the question: the comment
    P(pop(r, 900), C["voce17"] + 0.1, 0.45)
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
