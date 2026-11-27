#!/usr/bin/env python3
"""Stems for "O roubo da Mona Lisa" (stems only; levels are set by mix.py), built from the Eiffel caper kit:
  work/music.wav  the sneaky swing caper in D minor (walking pizzicato bass, brushes, vibes), a hushed pad for the whisper,
                  a brass stab on ROUBADA, the musette for Paris 1911, a closed-museum hush with a clock, pizzicato tiptoes
                  for the theft, a locked-door "dun-dun" and a relieved major turn for the plumber, the shock chords, a
                  double-time news montage, a music-box for the trunk, a run to Florence, a fanfare for the hero and a
                  bright caper for the crowds of today with a button at the end.
  work/sfx.wav    the whispered "shh", whooshes, stamps, a snore, glass, footsteps, the frame clatter, the rattling knob and
                  the lock, the door creak, crowd murmurs and gasps, calendar flips, newspapers, a pencil, the trunk lid,
                  a train whistle, the police whistle, the cell door, cheers, and phone camera shutters.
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


def build_music():
    r = rng(1911)
    m = np.zeros((2, N + SR))
    rb = C["roubou"]
    # ---- hook: hushed pad + tiptoe plucks, the ROUBADA stab launches the caper
    chord_pad(m, r, [50, 53, 57], 0.0, rb + 0.2, vel=0.35, warm=700)
    for t_, n in ((0.22, 45), (0.62, 50)): place(m, pluck(m2f(n), 0.6, rng(n), dur=0.4, bright=0.2), t_, 0.6)
    stab(m, r, [62, 65, 69, 74], rb, 1.0, 0.42, timp=38)
    caper(m, r, rb + 0.3, ST["paris"] - 0.05, rb + 0.3, tune=True)
    # ---- Paris 1911 + Peruggia: musette
    musette(m, r, ST["paris"], ST["vidro"], ST["paris"])
    place(m, glock(m2f(86), 0.7, r, 1.4), C["y1911"], 0.5)
    # ---- the glass case: the caper, light
    caper(m, r, ST["vidro"], ST["fechado"], ST["vidro"], drums=False, gain=0.8)
    for i, n in enumerate((86, 89, 93)): place(m, pn(glock(m2f(n), 0.4, rng(n), 0.9), 0.3), C["vidro"] + 0.3 + i * 0.08, 0.35)
    # ---- Monday, closed: hush + clock
    chord_pad(m, r, [38, 45, 50], ST["fechado"], ST["avental"] + 0.2, vel=0.4, warm=500)
    for i in range(int((ST["avental"] - ST["fechado"]) / BEAT)): place(m, pn(rim(0.25, r), 0.3), ST["fechado"] + i * BEAT, 0.35)
    # ---- the smocks, off the wall, the stairs: pizzicato tiptoes on the walking bass
    caper(m, r, ST["avental"], ST["porta"], ST["avental"], tune=False, drums=False, comp=False, gain=0.9)
    for i in range(14):
        t_ = ST["avental"] + 0.25 + i * BEAT
        if t_ < ST["porta"]: place(m, pluck(m2f([74, 77, 76, 72][i % 4]), 0.5, rng(90 + i), dur=0.18, bright=0.6, pos=0.1), t_ + SW * BEAT, 0.45)
    stab(m, r, [62, 65, 69], C["igual"] + 0.25, 0.6, 0.22, cym=False)
    # ---- the locked door: dun-dun; the plumber: relief in D major
    chord_pad(m, r, [38, 44, 50], ST["porta"], ST["encanador"] + 0.1, vel=0.35, warm=700)
    for i, n in enumerate((38, 37)): place(m, brass(m2f(n), 0.3 if i == 0 else 0.6, 0.9, rng(110 + i), kind="tuba"), C["tranc"] + i * 0.32, 0.8)
    chord_pad(m, r, [50, 54, 57, 62], C["abre"], ST["nota"], vel=0.36, warm=1500)
    for i, n in enumerate((74, 78, 81, 86)): place(m, glock(m2f(n), 0.5, rng(n), 1.0), C["abre"] + 0.1 + i * 0.07, 0.4)
    # ---- nobody notices: the caper; the next day: hush; "cadê": shock chord
    caper(m, r, ST["nota"], ST["pintor"], ST["nota"], gain=0.85)
    chord_pad(m, r, [50, 53, 57], ST["pintor"], ST["cade"] + 0.2, vel=0.28, warm=800)
    stab(m, r, [61, 64, 67, 70], C["cade"], 0.85, 0.36, cym=True, timp=37)
    # ---- closed a week: tense drone + roll; the queue: the caper; VAZIA: stab
    chord_pad(m, r, [38, 44, 50], ST["semana"], ST["fila"], vel=0.38, warm=600)
    for t_, v in snare_roll(ST["semana"] + 0.2, ST["fila"] - 0.05, 0.12, 0.6, r): place(m, pn(snare(v, r, 0.18, snappy=0.8, buzz=True), -0.1), t_, 0.45)
    caper(m, r, ST["fila"], ST["vazia"], ST["fila"], gain=0.9)
    stab(m, r, [62, 65, 69, 73], C["vazia"], 0.9, 0.45, timp=38)
    # ---- the news montage: double time; SUSPEITO: stab
    caper(m, r, ST["noticia"], ST["ladrao"], ST["noticia"], double=True, gain=0.95)
    stab(m, r, [61, 64, 67, 70], C["susp"], 0.9, 0.36, cym=True, timp=37)
    # ---- the thief whistles; the police question him (pad + rim); "nada": two low plucks
    for i, (n, d) in enumerate([(79, 0.25), (83, 0.25), (86, 0.5), (83, 0.25), (79, 0.5)]):
        place(m, pn(fife(m2f(n), d, 0.55, rng(300 + i)), 0.1), ST["ladrao"] + 0.1 + i * 0.2, 0.45)
    chord_pad(m, r, [38, 45, 50], ST["interroga"], ST["bau"], vel=0.34, warm=600)
    for i in range(int((ST["bau"] - ST["interroga"]) / BEAT)): place(m, pn(rim(0.25, r), 0.3), ST["interroga"] + i * BEAT, 0.32)
    for i, n in enumerate((38, 37)): place(m, pluck(m2f(n), 0.9, rng(130 + i), dur=0.5, bright=0.15), C["nada"] + 0.05 + i * 0.38, 0.9)
    # ---- two years in the trunk: a music box
    chord_pad(m, r, [50, 53, 57], ST["bau"], ST["mapa"], vel=0.26, warm=900)
    for i, n in enumerate([74, 77, 81, 79, 77, 74, 76, 72, 74, 77, 81, 86]):
        t_ = ST["bau"] + 0.15 + i * 0.33
        if t_ < ST["mapa"]: place(m, pn(musicbox(m2f(n), 0.5, rng(400 + i)), 0.2), t_, 0.5)
    # ---- to Florence: double time; selling: tense; PRESO: stab
    caper(m, r, ST["mapa"], ST["vender"], ST["mapa"], double=True, tune=False, gain=0.95)
    chord_pad(m, r, [38, 44, 50], ST["vender"], ST["preso"] + 0.1, vel=0.38, warm=700)
    stab(m, r, [62, 65, 68, 74], C["preso"] + 0.03, 0.8, 0.42, timp=None)
    # ---- for Italy: fanfare; 7 months: low drone; hero: the caper in D major with cymbals
    for i, n in enumerate((62, 66, 69, 74)): place(m, pn(brass(m2f(n), 0.3 if i < 3 else 0.8, 0.8, rng(500 + i), kind="horn"), 0.1), C["italia"] + i * 0.14, 0.55)
    chord_pad(m, r, [50, 54, 57], C["italia"], ST["sete"], vel=0.32, warm=1400)
    chord_pad(m, r, [26, 33, 38], ST["sete"], ST["heroi"], vel=0.45, warm=400)
    caper(m, r, ST["heroi"], ST["ironico"], ST["heroi"], prog=["D", "G", "A7", "D"], gain=1.0)
    stab(m, r, [62, 66, 69, 74], C["heroi"], 0.9, 0.4, timp=38)
    # ---- the irony: hush, a sly vibes figure on the wink
    chord_pad(m, r, [50, 53, 57], ST["ironico"], ST["famosa"] + 0.3, vel=0.28, warm=700)
    for i, n in enumerate((69, 72, 76)): place(m, pn(vibes(m2f(n), 0.45, rng(n), 1.0), 0.2), C["iron"] + 0.27 + i * 0.08, 0.5)
    # ---- the crowds of today: the bright caper, a stab on FAMOSA, the button on INTEIRO
    caper(m, r, ST["famosa"], DUR, ST["famosa"], prog=["D", "G", "A7", "D"], gain=0.95)
    stab(m, r, [62, 66, 69, 74], C["famosa"], 0.85, 0.36, cym=True)
    end = C["inteiro"] + 0.45
    stab(m, r, [62, 66, 69, 74], end, 1.0, 0.5, timp=38)
    for i, n in enumerate((74, 78, 81, 86)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 1.2), 0.2), end + 0.1 + i * 0.06, 0.55)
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


def build_sfx():
    r = rng(11)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    # hook: shh, the whip, the stamp; the snoring guard, tiptoe steps
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(whoosh(r, 0.55, 0.5), ST["hookB"] - 0.05, 0.7)
    P(stamp_thunk(r), C["roubou"], 0.9); P(pop(r, 1400), C["mona0"] + 0.1, 0.3)
    P(snore(r), ST["hookC"] + 0.1, 0.5); P(snore(r, 0.8), ST["hookC"] + 1.05, 0.45)
    for k in range(int((ST["paris"] - ST["hookC"]) / 0.33)): P(G.stroll_step(r, 0.2), ST["hookC"] + 0.1 + k * 0.33, 0.18, 0.2)
    # Paris + name
    P(whoosh(r, 0.4, 0.3), C["paris"] - 0.05, 0.5)
    P(pop(r, 1200), C["vinc"], 0.5); P(ting(r, [98], 0.4), C["louvre"] + 0.05, 0.3)
    # the glass slides on: whoosh + glass
    P(whoosh(r, 0.35, 0.2), C["vidro"] - 0.2, 0.4); P(glass(r), C["vidro"] + 0.25, 0.4)
    # Monday: a calendar page, the FECHADO stamp
    P(page_flip(r), C["seg"], 0.6); P(stamp_thunk(r), C["fech"], 0.85)
    # three workers walking in, the halt
    for i in range(3):
        for k in range(int((C["igual"] - 0.25 - ST["avental"]) / 0.3)): P(G.stroll_step(r, 0.4), ST["avental"] + 0.05 + i * 0.1 + k * 0.3, 0.26, -0.3 + 0.3 * i)
    P(pop(r, 1500), C["igual"] - 0.2, 0.35)
    # off the wall, the frame on the stairs
    P(whoosh(r, 0.35, 0.2), C["tira"], 0.4); P(clink_(r), C["parede"], 0.3)
    P(whoosh(r, 0.3, 0.2), C["larga"], 0.3); P(door_clank(r) * 0.6, C["moldura"] + 0.03, 0.45)
    # the locked door: the knob rattles, the lock; the plumber, the door creaks open
    P(G.rattle(C["tranc"] + 0.45 - C["porta"], r, density=26), C["porta"], 0.4, 0.2)
    P(impact(r) * 0.5, C["tranc"], 0.4); P(pop(r, 1500), C["tranc"] + 0.2, 0.3)
    for k in range(5): P(G.stroll_step(r, 0.4), ST["encanador"] + k * 0.3, 0.3, -0.3)
    P(G.creak(0.7, r), C["abre"] + 0.02, 0.45, 0.3)
    # nobody notices: murmur + steps; the next day: calendar; the painter; CADÊ: gasp
    P(crowd_bed(ST["pintor"] - ST["nota"] + 0.3, r, voices=4), ST["nota"], 0.16)
    for k in range(6): P(G.stroll_step(r, 0.4), ST["nota"] + 0.1 + k * 0.28, 0.22, 0.2)
    P(page_flip(r), C["seg2"], 0.55); P(pop(r, 900), C["pintor"], 0.3)
    P(gasp(r, 1), C["cade"] + 0.02, 0.6); P(pop(r, 1500), C["cade"] + 0.05, 0.4)
    # closed a week: a page per day
    k0, k1 = C["fecha"] + 0.15, C["semana"] + 0.55
    for d in range(1, 8): P(page_flip(r), k0 + (k1 - k0) * d / 8, 0.35, 0.2)
    # the queue: murmur; VAZIA: crowd gasp
    P(crowd_bed(ST["noticia"] - ST["fila"], r, voices=10), ST["fila"], 0.24)
    P(gasp(r, 6), C["vazia"] + 0.02, 0.7)
    # the world's papers land; Picasso: name pop + stamp
    for t_ in C["news"]: P(page_flip(r), t_ - 0.12, 0.55); P(paper_rip(r, 0.06), t_, 0.25)
    P(pop(r, 1100), C["picasso"], 0.5); P(stamp_thunk(r), C["susp"], 0.85)
    # questioned: pencil; 2x pop; "nada": pop
    P(scribble(0.9, r), C["interroga"] + 0.1, 0.5); P(pop(r, 1300), C["duas"], 0.45); P(pop(r, 1500), C["nada"] + 0.05, 0.35)
    # the trunk: year ticks, the lid creaks open, a sparkle
    for i in range(3): P(tick(r), C["dois"] + i * 0.33, 0.45)
    P(G.creak(0.6, r, rate0=90, rate1=150), C["anos"] + 0.1, 0.5); P(ting(r, [93, 98, 101], 0.5, 0.06), C["bau"], 0.4)
    # to Florence: the train; the sale: gasp; PRESO: police whistle + stamp
    train_whistle(r, C["flor"] - 0.2, s)
    P(gasp(r, 2), C["vender"] + 0.17, 0.55)
    P(ref_whistle(0.5, r), ST["preso"] + 0.05, 0.45, 0.1); P(stamp_thunk(r), C["preso"], 0.55)
    # Italy: flag flutter; the cell door; the hero: cheers
    P(G.flag_flutter(1.2, r), C["italia"], 0.35)
    P(door_clank(r), ST["sete"] + 0.05, 0.6); P(pop(r, 1200), C["sete"], 0.4)
    P(cheer(ST["ironico"] - ST["heroi"] + 0.4, r, people=24), ST["heroi"], 0.5); P(pop(r, 900), C["heroi"], 0.4)
    # the wink; the phones: shutters and a burst on FAMOSA and INTEIRO
    P(ting(r, [98, 103], 0.45, 0.06), C["iron"] + 0.27, 0.35)
    for k in range(10): P(shutter(r), ST["famosa"] + 0.1 + k * (C["famosa"] - ST["famosa"]) / 10 * rng(k).random(), 0.35, (k % 3 - 1) * 0.4)
    for k in range(8): P(shutter(r), C["famosa"] + k * 0.04, 0.4, (k % 3 - 1) * 0.5)
    P(crowd_bed(DUR - ST["famosa"], r, voices=8), ST["famosa"], 0.2)
    for k in range(6): P(shutter(r), ST["inteiro"] + 0.2 + k * 0.25, 0.3, (k % 3 - 1) * 0.5)
    for k in range(6): P(shutter(r), C["inteiro"] + k * 0.035, 0.4, (k % 3 - 1) * 0.5)
    P(ting(r, [98, 103], 0.45, 0.06), C["inteiro"] + 0.5, 0.35)
    return fades(s[:, :N], 0.002, 0.2)


def clink_(r):
    return G.clink(r)


if __name__ == "__main__":
    import sys
    if "sfx" not in sys.argv[1:]:
        mus = build_music()
        write_wav(W("music.wav"), norm(mus) * 0.9)
        print("music done")
    sfx = build_sfx()
    write_wav(W("sfx.wav"), norm(sfx) * 0.9)
    print(f"stems: {N} samples = {DUR:.3f} s")
