#!/usr/bin/env python3
"""Stems for "A ilha das cobras" (Queimada Grande) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, a stab on PROIBIDA, the sneaky caper, the bright caper for the island,
                  stabs on the stamps, a sad trombone for the mice, slide whistles for the bird and the snakes, a tense night
                  pad with heartbeat timpani for the lighthouse legend, a relieved chord on LENDA, the button on the question.
  work/sfx.wav    waves at the landing and around the island, birds and a breeze in the forest, crickets at night, whooshes on
                  place changes, stamps, card pops, a page, a phone ting, coins, gasps, a creak at the window."""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
from lib149 import (kick, rim, tick, ting, pop, poof, stamp_thunk, paper_rip, page_flip, scribble, gavel, gulp,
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
    r = rng(2026)
    m = np.zeros((2, N + SR))
    # ---- hook: hush + tiptoes; PROIBIDA: a stab; the snake on the sign: a slide whistle
    chord_pad(m, r, [50, 53, 57], 0.0, C["proib"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    stab(m, r, [62, 65, 69, 74], C["proib"], 1.0, 0.45, timp=38)
    hop(m, C["voce0"], True, 0.5)
    # ---- the reason isn't what you think: the sneaky caper (no drums), a question on PENSA
    caper(m, r, ST["motivo"], ST["queimada"], ST["motivo"], drums=False, gain=0.8)
    for i, n in enumerate((74, 76)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 0.8), 0.2), C["pensa"] + i * 0.18, 0.45)
    # ---- the island and the map: the bright caper
    caper(m, r, ST["queimada"], ST["apelido"], ST["queimada"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- the nickname: a question, then COBRAS: the big stab and the caper
    chord_pad(m, r, [50, 53, 57], ST["apelido"], C["cobras3"], vel=0.3, warm=700)
    for i, n in enumerate((72, 74)): place(m, pn(vibes(m2f(n), 0.5, rng(n + 1), 0.8), -0.2), C["apelido"] + i * 0.18, 0.45)
    stab(m, r, [62, 65, 69, 74], C["cobras3"], 1.0, 0.45, timp=38)
    caper(m, r, C["cobras3"] + 0.3, ST["semrato"], C["cobras3"] + 0.3, gain=0.85)
    for i, n in enumerate((81, 85, 88)): place(m, pn(glock(m2f(n), 0.4, rng(300 + i), 0.6), 0.2), C["nenhum"] + 0.35 + i * 0.1, 0.4)
    # ---- no mice: the sad trombone; the bird: tiptoes and a slide whistle
    chord_pad(m, r, [50, 53, 57], ST["semrato"], ST["passarinho"], vel=0.25, warm=700)
    sad_trombone(m, r, C["rato"] + 0.05)
    caper(m, r, ST["passarinho"], ST["internet"], ST["passarinho"], drums=False, gain=0.8)
    hop(m, C["passarinho"], True, 0.55)
    # ---- the internet swears: a pad, then a ripple of plinks as the snakes fill the squares
    chord_pad(m, r, [50, 53, 57], ST["internet"], ST["descendo"], vel=0.3, warm=800)
    for i in range(10): place(m, pn(glock(m2f(74 + (i * 3) % 12), 0.35, rng(500 + i), 0.4), (i % 3 - 1) * 0.3), C["uma"] + 0.25 + i * 0.09, 0.3)
    # ---- imagine stepping off the boat: the bright caper; each step: a snake
    caper(m, r, ST["descendo"], C["cobra7"], ST["descendo"], prog=MAJ, tunes=TUNE_MAJ, gain=0.85)
    stab(m, r, [62, 66, 69, 74], C["cobra7"], 1.0, 0.4, timp=38)
    # ---- the catch: hush; 400 THOUSAND: a tense pad and the big stab
    chord_pad(m, r, [50, 53, 57], ST["detalhe"], ST["quatrocentas"], vel=0.3, warm=700)
    chord_pad(m, r, [38, 44, 50], ST["quatrocentas"], C["quatro"], vel=0.38, warm=650, att=0.6)
    stab(m, r, [50, 53, 56, 62], C["quatro"], 1.0, 0.5, timp=37)
    caper(m, r, C["quatro"] + 0.4, ST["milhares"], C["quatro"] + 0.4, gain=0.75)
    # ---- the scientists: the light caper; MITO: a stab and a sparkle
    caper(m, r, ST["milhares"], ST["faroleiro"], ST["milhares"], prog=MAJ, tunes=TUNE_MAJ, drums=False, gain=0.8)
    stab(m, r, [62, 66, 69], C["milhares"], 0.9, 0.35, cym=True)
    # ---- the lighthouse legend at night: a tense pad and heartbeat timpani; the window: a low stab
    chord_pad(m, r, [38, 44, 50], ST["faroleiro"], ST["lenda"], vel=0.38, warm=600, att=0.8)
    for k in range(6): place(m, timpani(m2f(38), 0.6, r, 0.6), ST["faroleiro"] + 0.3 + k * 0.55, 0.55)
    stab(m, r, [50, 53, 56], C["janela"], 0.85, 0.4, cym=False, timp=37)
    # ---- LENDA: the stamp chord, relief (major) and a plink
    stab(m, r, [62, 66, 69, 74], C["lenda"], 1.0, 0.45, timp=38)
    chord_pad(m, r, [50, 54, 57, 62], C["lenda"] + 0.3, ST["virada"], vel=0.3, warm=1000, att=0.3)
    # ---- the twist: a stab; the ban is for you too: the gentle caper
    stab(m, r, [62, 65, 69, 74], C["virada"], 1.0, 0.45, timp=38)
    caper(m, r, ST["protegeVoce"], ST["protegeCobras"], ST["protegeVoce"], prog=MAJ, tunes=TUNE_MAJ, drums=False, gain=0.75)
    # ---- protect the snakes: a soft chord; FROM YOU: the big stab
    chord_pad(m, r, [50, 54, 57], ST["protegeCobras"], C["voce13"], vel=0.32, warm=900)
    for i, n in enumerate((74, 78, 81)): place(m, glock(m2f(n), 0.5, rng(n), 0.8), C["proteger13"] + 0.05 + i * 0.08, 0.35)
    stab(m, r, [50, 53, 56, 62], C["voce13"], 1.0, 0.5, timp=37)
    # ---- endangered: a sad pad and a falling line
    chord_pad(m, r, [38, 41, 45, 50], ST["extincao"], ST["traficante"], vel=0.34, warm=600, att=0.6)
    for i, n in enumerate((69, 67, 65, 62)): place(m, pn(vibes(m2f(n), 0.45, rng(700 + i), 0.9), 0.2), C["extincao"] + 0.1 + i * 0.32, 0.4)
    # ---- the fake scientist: the sneaky caper; the wink: a glock
    caper(m, r, ST["traficante"], ST["mercado"], ST["traficante"], drums=False, gain=0.8)
    place(m, pn(glock(m2f(86), 0.5, rng(9), 0.6), 0.3), C["fingindo"] + 0.1, 0.4)
    # ---- the black market: the caper with drums; THIRTY THOUSAND: a stab
    caper(m, r, ST["mercado"], ST["ouseja"], ST["mercado"], gain=0.85, double=True)
    stab(m, r, [62, 65, 69, 74], C["trinta"], 1.0, 0.45, timp=38)
    # ---- in other words: a warm sunset pad; the most dangerous animal: hush and heartbeats; US: the stab
    chord_pad(m, r, [50, 54, 57, 62], ST["ouseja"], ST["perigoso"], vel=0.32, warm=900, att=0.6)
    chord_pad(m, r, [38, 44, 50], ST["perigoso"], C["nos"], vel=0.34, warm=600)
    for k in range(3): place(m, timpani(m2f(38), 0.55, r, 0.6), ST["perigoso"] + 0.25 + k * 0.45, 0.5)
    stab(m, r, [50, 53, 56, 62], C["nos"], 1.0, 0.5, timp=37)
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


LANDING = {"hookB", "motivo", "descendo", "passo", "protegeVoce", "voce"}
SEA = {"queimada", "quatrocentas", "ouseja"}
NIGHT = {"faroleiro", "janela", "lenda", "mercado"}
DESK = {"litoral", "internet"}
place_of = lambda n: "land" if n in LANDING else "sea" if n in SEA else "night" if n in NIGHT else "desk" if n in DESK else ("clear" if n in ("metro", "milhares") else "forest")


def build_sfx():
    r = rng(61)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts, names = C["cuts"], C["names"]
    for k in range(1, len(cuts)):
        if place_of(names[k]) != place_of(names[k - 1]): P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    for k in range(len(cuts)):
        a, b = cuts[k], cuts[k + 1] if k + 1 < len(cuts) else DUR
        pl = place_of(names[k])
        if pl == "land": P(G.water_bed(b - a + 0.2, r, close=0.9), a, 0.32); P(G.breeze(b - a + 0.2, r, level=0.5), a, 0.12)
        if pl == "sea": P(G.water_bed(b - a + 0.2, r, close=0.4), a, 0.22); P(G.breeze(b - a + 0.2, r, level=0.7), a, 0.15)
        if pl in ("forest", "clear"): P(G.bird_chirps(b - a + 0.2, r, density=0.35), a, 0.16); P(G.breeze(b - a + 0.2, r, level=0.4), a, 0.08)
        if pl == "night": P(G.crickets(b - a + 0.2, r, voices=3), a, 0.16)
    # hook: shh, the stamp, the snake on the sign
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(stamp_thunk(r), C["proib"], 0.85); P(pop(r, 1100), C["voce0"], 0.4)
    # the reason: the question mark, the thought cloud
    P(pop(r, 1600), C["motivo"], 0.4); P(pop(r, 1000), C["pensa"], 0.45)
    # the island: the title; the map: the page
    P(pop(r, 1100), C["queimada"] + 0.05, 0.45); P(page_flip(r), ST["litoral"] + 0.05, 0.7)
    # the nickname: the question; COBRAS: pops as they appear, the title
    P(pop(r, 1600), C["apelido"], 0.4)
    for i in range(7): P(pop(r, 900 + 120 * i), ST["cobras"] + 0.15 + i * 0.09, 0.3, (i % 3 - 1) * 0.4)
    P(stamp_thunk(r), C["cobras3"], 0.8)
    # the name tag, the globe, ONLY HERE
    P(pop(r, 1100), C["jararaca"], 0.45); P(pop(r, 1300), C["nenhum"], 0.4); P(stamp_thunk(r), C["nenhum"] + 0.35, 0.75)
    # the mouse with the X
    P(pop(r, 900), C["rato"], 0.45)
    # the bird: a flutter, a chirp
    P(G.bird_chirps(0.6, r, density=2.0), C["passarinho"], 0.35); P(G.flag_flutter(0.5, r), C["passarinho"], 0.3)
    # the phone: a ting; the squares filling: pops
    P(ting(r, [88, 93], 0.5, 0.08), C["internet"] + 0.05, 0.45)
    P(pop(r, 1200), C["uma"], 0.45)
    for i in range(16): P(pop(r, 800 + 60 * (i % 7)), C["uma"] + 0.25 + i * 0.05, 0.22, (i % 3 - 1) * 0.5)
    # stepping off the boat: the arrow; each step: a snake pop; the jump: a gasp
    P(pop(r, 1400), C["voce7"], 0.4)
    t_ = C["barco"] - 0.3
    while t_ < C["passo"] - 0.1: P(tick(r), t_, 0.2, 0.15 * np.sin(t_ * 5)); t_ += 0.32
    P(pop(r, 1000), C["passo"], 0.45); P(pop(r, 1200), C["passo"] + 0.25, 0.4); P(pop(r, 900), C["cobra7"], 0.5); P(gasp(r, 3), C["cobra7"] + 0.1, 0.4)
    # the catch: the magnifier; 400 THOUSAND: the title and the snakes popping all over the island
    P(pop(r, 1500), C["detalhe"], 0.4); P(stamp_thunk(r), C["quatro"], 0.85)
    for i in range(12): P(pop(r, 700 + 90 * i), C["quatro"] - 0.2 + i * 0.075, 0.2, (i % 3 - 1) * 0.5)
    # the scientists: the tag; MITO: the stamp
    P(pop(r, 1100), C["cientistas"], 0.45); P(stamp_thunk(r), C["milhares"], 0.85)
    # the legend: a creak at the window, the question; LENDA: the stamp, laughs
    P(G.creak(0.6, r), ST["janela"] + 0.3, 0.3); P(pop(r, 1600), C["janela"], 0.4)
    P(stamp_thunk(r), C["lenda"], 0.85); P(cheer(1.0, r, people=4), C["lenda"] + 0.2, 0.3)
    # the twist: the ribbon; YOU: the arrow; the scared snake; PROTEGIDA: the stamp; FROM YOU: the stamp and a gasp
    P(pop(r, 1100), C["virada"], 0.45); P(pop(r, 1400), C["voce12"], 0.4); P(pop(r, 900), C["cobras12"], 0.35)
    P(stamp_thunk(r), C["proteger13"], 0.8); P(stamp_thunk(r), C["voce13"], 0.85); P(gasp(r, 2), C["voce13"] + 0.12, 0.35)
    # endangered: the stamp; the smuggler: the question, the tag
    P(stamp_thunk(r), C["extincao"], 0.85); P(pop(r, 1600), C["traficante"] + 0.1, 0.4); P(pop(r, 1100), C["cientista14"], 0.45)
    # the market: the money (coins), the title
    P(pop(r, 1000), C["falam"], 0.4); P(ting(r, [84, 91], 0.55, 0.06), C["falam"] + 0.05, 0.4); P(G.clink(r), C["falam"] + 0.12, 0.35)
    P(stamp_thunk(r), C["trinta"], 0.8); P(G.clink(r), C["trinta"] + 0.1, 0.35); P(G.clink(r), C["trinta"] + 0.22, 0.3)
    # the most dangerous animal: the question; US: the stamp and a gasp
    P(pop(r, 1600), C["perigoso"], 0.4); P(stamp_thunk(r), C["nos"], 0.85); P(gasp(r, 2), C["nos"] + 0.1, 0.35)
    # the question: the comment pop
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
