#!/usr/bin/env python3
"""Stems for "O homem que vendeu a Torre Eiffel" (stems only; levels are set by mix.py):
  work/music.wav  a sneaky swing caper in D minor (walking pizzicato bass, brushes, a vibes tune), a hushed pad for the
                  whisper, a brass stab when the tower is SOLD, a musette accordion for Paris 1925, pizzicato tiptoes for the
                  forgery, a tense drone for the secret meeting, a relieved major turn, a double-time run to Vienna,
                  a sad trombone for Poisson, the groove back for DE NOVO, a chase, a low foghorn drone for Alcatraz and a
                  hush for the certificate with a little button at the end.
  work/sfx.wav    the whispered "shh", whooshes, stamps, the cash register, paper and newspaper, the idea ding, the pen,
                  footsteps, the chandelier, counter ticks and an iron clang, the fish hook, a gulp, the envelope slides,
                  a train whistle, the police whistle, the hat pop, the cell door, typewriter keys and its bell.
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
                    slide_whistle, impact, gasp, crowd_bed)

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
    r = rng(2026)
    m = np.zeros((2, N + SR))
    vend, paris = C["vend"], ST["paris"]
    # ---- hook: a hushed low pad and two tiptoe plucks, then the SOLD stab launches the caper
    chord_pad(m, r, [50, 53, 57], 0.0, vend + 0.2, vel=0.35, warm=700)
    for t_, n in ((0.22, 45), (0.62, 50)): place(m, pluck(m2f(n), 0.6, rng(n), dur=0.4, bright=0.2), t_, 0.6)
    stab(m, r, [62, 65, 69, 74], vend, 1.0, 0.42, timp=38)
    caper(m, r, vend + 0.3, paris - 0.05, vend + 0.3, tune=True)
    # "NEM": a muted wah-wah
    for i, n in enumerate((64, 63)):
        place(m, pn(brass(m2f(n), 0.24 if i == 0 else 0.45, 0.6, rng(70 + i), kind="horn", scoop=-40, fall=(-1.0 if i else 0)), -0.1), C["nem"] + 0.05 + i * 0.27, 0.6)
    # ---- Paris 1925: musette
    musette(m, r, paris, ST["cafe"], paris)
    place(m, glock(m2f(86), 0.7, r, 1.4), C["y1925"], 0.5)
    # ---- café / newspaper / the costly tower / the idea: the caper, lighter
    caper(m, r, ST["cafe"], ST["falsifica"], ST["cafe"], drums=True, gain=0.85)
    # ---- forgery + visiting card: pizzicato tiptoes, no drums
    caper(m, r, ST["falsifica"], ST["chegam"], ST["falsifica"], tune=False, drums=False, comp=False, gain=0.9)
    for i in range(8):
        t_ = ST["falsifica"] + 0.25 + i * BEAT
        if t_ < ST["chegam"]: place(m, pluck(m2f([74, 77, 76, 72][i % 4]), 0.5, rng(90 + i), dur=0.18, bright=0.6, pos=0.1), t_ + SW * BEAT, 0.45)
    # ---- the dealers arrive (caper) -> the secret salon (tense drone with a clock)
    caper(m, r, ST["chegam"], ST["secreta"], ST["chegam"], tune=False, gain=0.8)
    chord_pad(m, r, [38, 45, 50], ST["secreta"], ST["tons"], vel=0.42, warm=500)
    chord_pad(m, r, [62, 65, 68], ST["secreta"] + 0.3, ST["recado"], vel=0.22, warm=1400)
    for i in range(int((ST["tons"] - ST["secreta"]) / BEAT)): place(m, pn(rim(0.25, r), 0.3), ST["secreta"] + i * BEAT, 0.35)
    for i, n in enumerate((86, 89, 93, 98)): place(m, pn(glock(m2f(n), 0.4, rng(n), 0.9), 0.3), C["luxo"] + i * 0.09, 0.35)
    # "vender": dun-dun; "sucata": a chromatic shock chord
    for i, n in enumerate((38, 37)): place(m, brass(m2f(n), 0.3 if i == 0 else 0.6, 0.9, rng(110 + i), kind="tuba"), C["vender"] + i * 0.32, 0.8)
    place(m, timpani(m2f(38), 0.8, r, 1.2), C["vender"], 0.5)
    stab(m, r, [61, 64, 67, 70], C["sucata"], 0.8, 0.36, cym=False, timp=37)
    # ---- 7 000 t: a rising drum roll into an iron hit
    for t_, v in snare_roll(C["sete"], C["ferro"], 0.15, 0.75, r): place(m, pn(snare(v, r, 0.18, snappy=0.8, buzz=True), -0.1), t_, 0.55)
    stab(m, r, [38, 45, 50, 53], C["ferro"], 0.9, 0.5, timp=38)
    # ---- psiu: hush
    chord_pad(m, r, [50, 53, 57], ST["segredo"], ST["poisson"] + 0.3, vel=0.3, warm=600)
    # ---- Poisson: the caper again (no tune), two low pizzicato "hmm"s on "desconfiado"
    caper(m, r, ST["poisson"], ST["mestre"], ST["poisson"], tune=False, gain=0.8)
    for i, n in enumerate((38, 37)): place(m, pluck(m2f(n), 0.9, rng(130 + i), dur=0.5, bright=0.15), C["desc"] + 0.05 + i * 0.38, 0.9)
    # ---- the master move: the caper with the tune, a sly vibes gliss on "mestre"
    caper(m, r, ST["mestre"], ST["provou"], ST["mestre"], gain=0.9)
    # ---- convinced / he pays: D major relief, glock on the check, cash
    chord_pad(m, r, [50, 54, 57, 62], ST["provou"], ST["foge"], vel=0.38, warm=1500)
    caper(m, r, ST["provou"] + BEAT * 2, ST["foge"], ST["provou"] + BEAT * 2, tune=False, prog=["D", "G", "A7", "D"], gain=0.8)
    for i, n in enumerate((74, 78, 81, 86)): place(m, glock(m2f(n), 0.5, rng(n), 1.0), C["provou"] + i * 0.07, 0.4)
    # ---- the run to Vienna: double time
    caper(m, r, ST["foge"], ST["vergonha"], ST["foge"], double=True, gain=0.95)
    # ---- Poisson's shame: sad trombone, then tiptoes past the police
    chord_pad(m, r, [43, 46, 50], ST["vergonha"], ST["volta"], vel=0.25, warm=600)
    sad_trombone(m, r, C["verg"] + 0.08)
    for i in range(6):
        t_ = ST["policia1"] + 0.1 + i * 0.26
        if t_ < ST["volta"]: place(m, pluck(m2f([45, 50, 45, 49, 45, 50][i]), 0.6, rng(150 + i), dur=0.2, bright=0.3), t_, 0.55)
    # ---- a little later: a soft clock and the walking bass alone until he pops back in
    chord_pad(m, r, [50, 53, 57], ST["volta"], C["volta"] + 0.3, vel=0.28, warm=700)
    caper(m, r, ST["volta"] + 0.1, C["volta"], ST["volta"] + 0.1, tune=False, drums=False, comp=False, gain=0.7)
    # ---- he's back: the caper, and DE NOVO
    stab(m, r, [62, 65, 69], C["volta"], 0.7, 0.25, cym=False)
    caper(m, r, C["volta"] + 0.2, ST["telefone"], C["volta"] + 0.2, gain=0.95)
    stab(m, r, [62, 65, 69, 74], C["novo"], 1.0, 0.4, timp=38)
    # ---- the phone + the chase
    chord_pad(m, r, [38, 44, 50], ST["telefone"], ST["fuga"] + 0.1, vel=0.35, warm=700)
    caper(m, r, ST["fuga"], ST["ilha"], ST["fuga"], double=True, tune=False, gain=1.0)
    # ---- Alcatraz: low drone + foghorn, the door
    chord_pad(m, r, [26, 33, 38], ST["ilha"], ST["certidao"] + 0.5, vel=0.5, warm=400)
    place(m, brass(m2f(31), 1.3, 0.7, rng(170), kind="soft", scoop=-10), ST["ilha"] + 0.1, 0.6)
    # ---- the certificate: hush, then the button
    chord_pad(m, r, [50, 53, 57], ST["certidao"], DUR, vel=0.25, warm=700)
    end = C["vendedor"] + 0.5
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


def build_sfx():
    r = rng(7)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    # hook
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(whoosh(r, 0.55, 0.5), ST["hookB"] - 0.05, 0.7)
    P(stamp_thunk(r), C["vend"], 0.9); P(kaching(r), C["vend"] + 0.06, 0.6, 0.2)
    P(pop(r, 1400), C["nem"] + 0.02, 0.4)
    # Paris + café + newspaper + bills + idea
    P(whoosh(r, 0.4, 0.3), C["paris"] - 0.05, 0.5)
    P(pop(r, 1200), C["lustig"], 0.5)
    P(page_flip(r), C["jornal"] - 0.1, 0.8); P(paper_rip(r, 0.12), C["velha"], 0.3)
    for i in range(6): P(page_flip(r), C["cara"] + i * 0.17, 0.35, (i % 2) * 0.4 - 0.2)
    P(ting(r, [86, 91], 0.5, 0.05), C["cara"] + 0.1, 0.35)
    P(ting(r, [93, 98, 101], 0.6, 0.05), C["ideia"], 0.55)
    # forgery: stamp, pen, the card
    P(stamp_thunk(r), C["fals"], 0.9)
    P(scribble(0.85, r), C["papeis"], 0.6)
    P(pop(r, 1000), C["vice"], 0.5); P(ting(r, [98], 0.4), C["vice"] + 0.05, 0.3)
    # footsteps of the dealers on the pavement, a street murmur, the hotel door
    P(crowd_bed(ST["secreta"] - ST["chegam"] + 0.3, r, voices=4), ST["chegam"], 0.18)
    for i in range(5):
        t0 = ST["chegam"] + 0.05 + i * 0.27
        for k in range(6):
            t_ = t0 + k * 0.31
            if t_ < ST["secreta"]: P(G.stroll_step(r, 0.4), t_, 0.32, -0.3 + 0.12 * i)
    P(shh(r, 0.6), C["secreta"] + 0.05, 0.45)
    P(ting(r, [100, 103, 107, 110], 0.4, 0.06), C["luxo"], 0.35)
    # the plan: the tag slap; scrap: a gasp and the question pop
    P(paper_rip(r, 0.1), C["vender"] + 0.05, 0.5); P(pop(r, 700), C["vender"] + 0.08, 0.4)
    P(gasp(r, 4), C["sucata"] + 0.02, 0.6); P(pop(r, 1500), C["sucata"] + 0.08, 0.35)
    # 7 000 t: counter ticks accelerating, then iron
    t_, gap = C["sete"], 0.12
    while t_ < C["ferro"]: P(tick(r), t_, 0.5); t_ += gap; gap = max(0.045, gap * 0.9)
    P(gavel(r), C["ferro"], 0.6); P(impact(r), C["ferro"] + 0.01, 0.5)
    # psiu
    P(shh(r, 0.7), C["ning"], 0.55)
    # Poisson: name pop, the hook drops (reel + plink), the gulp, the question
    P(pop(r, 1100), C["andre"], 0.5)
    P(whoosh(r, 0.3, 0.2), C["morde"] - 0.25, 0.35); P(plink(r), C["morde"] + 0.05, 0.5)
    P(gulp(r), C["isca"] + 0.02, 0.6)
    P(pop(r, 1500), C["desc"], 0.35)
    # the master move: a sly slide whistle; the envelope slides over the baize
    P(slide_whistle(0.45, 600, 1500, r), C["mestre"], 0.35)
    P(whoosh(r, 0.35, 0.15), C["propina1"] - 0.15, 0.4); P(paper_rip(r, 0.08), C["propina1"] + 0.15, 0.25)
    # convinced, pays: check ding, cash + ka-ching twice
    P(ting(r, [98, 103], 0.5, 0.06), C["provou"], 0.45)
    P(whoosh(r, 0.35, 0.18), C["paga"] - 0.12, 0.4); P(kaching(r), C["paga"] + 0.15, 0.55)
    P(whoosh(r, 0.35, 0.18), C["propina2"] - 0.15, 0.4); P(kaching(r), C["propina2"] + 0.12, 0.65)
    # the run: quick steps, fluttering notes, the train whistle on Vienna
    for k in range(int((ST["mapa"] - ST["foge"]) / 0.17)): P(G.stroll_step(r, 0.2), ST["foge"] + k * 0.17, 0.3, 0.2)
    for i in range(4): P(page_flip(r), ST["foge"] + 0.2 + i * 0.3, 0.2)
    train_whistle(r, C["viena"] - 0.2, s)
    # Poisson's shame: a sweat drop plink; steps past the police
    P(plink(r) * 0.6, C["verg"] + 0.25, 0.3)
    for k in range(8): P(G.stroll_step(r, 0.5), ST["policia1"] + 0.05 + k * 0.29, 0.28, -0.2)
    # back + DE NOVO
    P(whoosh(r, 0.4, 0.3), C["volta"] - 0.4, 0.4); P(ting(r, [98, 101], 0.45, 0.06), C["volta"] + 0.05, 0.35)
    P(stamp_thunk(r), C["novo"], 0.9)
    # the phone + the police whistle; the chase, the hat
    P(ref_whistle(0.55, r), C["pol2"], 0.55, 0.1)
    for k in range(int((ST["ilha"] - ST["fuga"]) / 0.15)): P(G.stroll_step(r, 0.2), ST["fuga"] + k * 0.15, 0.32, (k % 2) * 0.3 - 0.15)
    P(ref_whistle(0.4, r), ST["fuga"] + 0.3, 0.35, -0.2)
    P(pop(r, 650), C["escapa"], 0.6); P(whoosh(r, 0.35, 0.25), C["escapa"] + 0.02, 0.4)
    # Alcatraz: the sea, the cell door
    P(lp(r.standard_normal(ns(2.8)), 500) * 0.25 * np.clip(tt(2.8) / 0.4, 0, 1), ST["ilha"], 0.4)
    P(door_clank(r), C["alca"], 0.75)
    # the certificate: a quiet clock, typewriter keys while the occupation is typed, the bell
    for i in range(int((C["aprendiz"] - ST["certidao"]) / 0.5)): P(tick(r) * 0.6, ST["certidao"] + 0.1 + i * 0.5, 0.25, 0.3)
    nchar = 19
    for i in range(nchar):
        t_ = C["aprendiz"] + (C["vendedor"] + 0.2 - C["aprendiz"]) * i / nchar
        P(typekey(r), t_, 0.5, 0.1)
    P(typebell(r), C["vendedor"] + 0.25, 0.45)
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
