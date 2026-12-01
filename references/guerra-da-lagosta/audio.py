#!/usr/bin/env python3
"""Stems for "A guerra da lagosta" (Brasil x França, 1961-1963) (stems only; levels are set by mix.py, under the voice):
  work/music.wav  hush and tiptoes for the whisper, a stab on GUERRA and a slide whistle on LAGOSTA, the sneaky caper, a
                  musette (accordion) for the French boats, a tiptoe walk for the lobster, slide-whistle hops, stabs on the
                  stamps, a low ship horn and a tense pad for the warship, a snare roll for the Navy, a samba batucada with a
                  whistle for CARNAVAL, the bright caper for the agreement and the dinner, a button on the question.
  work/sfx.wav    waves under the sea shots, bubbles under the sea floor, whooshes on place changes, stamps, card pops, page
                  flips, the pen signing, a murmur in the meeting room, a ship horn, confetti, laughter at the dinner."""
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
    r = rng(1963)
    m = np.zeros((2, N + SR))
    # ---- hook: hush + tiptoes; GUERRA: a stab; LAGOSTA: a slide whistle; the sneaky caper
    chord_pad(m, r, [50, 53, 57], 0.0, C["guerra0"] + 0.2, vel=0.35, warm=700)
    tiptoe(m, 0.22, (45, 50), 0.4, 0.6)
    stab(m, r, [62, 65, 69, 74], C["guerra0"], 1.0, 0.45, timp=38)
    hop(m, C["lagosta0"], True, 0.55)
    caper(m, r, C["lagosta0"] + 0.3, ST["y1961"], C["lagosta0"] + 0.3, gain=0.85)
    for i, n in enumerate((81, 85, 88)): place(m, pn(glock(m2f(n), 0.4, rng(300 + i), 0.6), 0.2), C["ridiculo"] + i * 0.12, 0.35)
    # ---- 1961, the French boats: the musette
    musette(m, r, ST["y1961"], ST["reclama"], ST["y1961"], gain=0.95)
    # ---- Brazil: it's OURS: a stab
    chord_pad(m, r, [43, 47, 50], ST["reclama"], C["nossa3"], vel=0.3, warm=800)
    stab(m, r, [62, 66, 69, 74], C["nossa3"], 1.0, 0.4, timp=38)
    # ---- France: it SWIMS, anyone can fish it: the musette, smug
    musette(m, r, ST["franca"], ST["anda"], ST["franca"], gain=0.9)
    # ---- Brazil: it WALKS: the tiptoe caper for the walk; the shelf: the bright caper
    caper(m, r, ST["anda"], ST["plataforma"], ST["anda"], drums=False, gain=0.85)
    caper(m, r, ST["plataforma"], ST["reuniao"], ST["plataforma"], prog=MAJ, tunes=TUNE_MAJ, gain=0.9)
    # ---- the serious meeting: a low pad, ANDA / NADA stabs
    chord_pad(m, r, [38, 45, 50], ST["reuniao"], ST["oficial"], vel=0.32, warm=650)
    stab(m, r, [62, 66, 69], C["anda6"], 0.8, 0.3, cym=False)
    stab(m, r, [61, 65, 68], C["nada6"], 0.8, 0.3, cym=False)
    # ---- the officer: tiptoes; the hops: slide whistles; the kangaroo: a stab; AVE: the big stab
    chord_pad(m, r, [50, 53, 57], ST["oficial"], ST["detalhe"], vel=0.26, warm=700)
    tiptoe(m, ST["oficial"] + 0.15, (45, 50, 52), 0.3, 0.5)
    tp = C["pulinhos"] - 0.4
    for k in range(4): hop(m, tp + k * 0.75, k % 2 == 0, 0.45)
    stab(m, r, [62, 65, 69], C["canguru"], 0.8, 0.3, cym=False)
    stab(m, r, [62, 66, 69, 74], C["ave"], 1.0, 0.45, timp=38)
    # ---- the catch: hush; SAIU DO PAPEL: a stab
    chord_pad(m, r, [50, 53, 57], ST["detalhe"], C["papel"], vel=0.3, warm=700)
    stab(m, r, [50, 56, 62], C["papel"], 0.9, 0.4, cym=True, timp=38)
    # ---- 1963: a tense pad, the ship horn; NAVIO DE GUERRA: the big stab
    chord_pad(m, r, [38, 44, 50], ST["y1963"], ST["brasil"], vel=0.4, warm=650, att=0.8)
    horn(m, ST["y1963"] + 0.3, 1.4, 33, 0.55)
    stab(m, r, [50, 53, 56, 62], C["guerra10"], 1.0, 0.5, timp=37)
    # ---- and Brazil? a question; the Navy: a snare roll and a fanfare stab
    for i, n in enumerate((74, 76)): place(m, pn(vibes(m2f(n), 0.5, rng(n), 0.8), 0.2), C["brasil11"] + i * 0.18, 0.45)
    for t_, v_ in snare_roll(ST["marinha"] + 0.05, C["carnaval"] - 0.1, 0.25, 0.7, r): place(m, pn(snare(v_, r, 0.12, snappy=0.7), -0.1), t_, 0.4)
    stab(m, r, [62, 66, 69, 74], C["marinha11"], 0.9, 0.35, timp=38)
    # ---- CARNAVAL: the batucada with a whistle
    batucada(m, r, C["carnaval"] - 0.05, ST["avisou"] + 0.2, gain=1.0)
    # ---- the government: NÃO: a stab
    chord_pad(m, r, [38, 44, 50], ST["avisou"], C["nao12"], vel=0.3, warm=650)
    stab(m, r, [50, 53, 56], C["nao12"], 0.95, 0.45, cym=True, timp=38)
    # ---- any shots? a tense pad, heartbeat timpani; NENHUM: a relieved major chord, a plink
    chord_pad(m, r, [38, 44, 50], ST["tiro"], ST["nenhum"], vel=0.36, warm=600)
    for k in range(3): place(m, timpani(m2f(38), 0.6, r, 0.6), ST["tiro"] + 0.3 + k * 0.45, 0.6)
    chord_pad(m, r, [50, 54, 57, 62], ST["nenhum"], ST["acordo"], vel=0.3, warm=1000, att=0.3)
    for i, n in enumerate((74, 78, 81)): place(m, glock(m2f(n), 0.5, rng(n), 0.8), C["nenhum"] + 0.1 + i * 0.08, 0.4)
    horn(m, C["embora"], 1.0, 35, 0.35)
    # ---- the agreement and the fleet: the bright caper; SEM TIRO: a stab; lobster for everyone: the caper to the end
    caper(m, r, ST["acordo"], ST["voce"], ST["acordo"], prog=MAJ, tunes=TUNE_MAJ, gain=0.95)
    stab(m, r, [62, 66, 69, 74], C["tiro16"], 0.9, 0.35, timp=None)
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


def build_sfx():
    r = rng(61)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    cuts, sets = C["cuts"], C["sets"]
    for k in range(1, len(cuts)):
        if sets[k] != sets[k - 1]: P(G.whoosh(0.35, r, peak=0.2), cuts[k] - 0.12, 0.28, (k % 2) * 0.4 - 0.2)
    for k in range(len(cuts)):
        a, b = cuts[k], cuts[k + 1] if k + 1 < len(cuts) else DUR
        if sets[k] == "mar": P(G.water_bed(b - a + 0.2, r, close=0.8), a, 0.3); P(G.breeze(b - a + 0.2, r, level=0.5), a, 0.12)
        if sets[k] == "fundo": P(G.bubbles(b - a + 0.2, r, 6, f_lo=250, f_hi=1500), a, 0.28); P(lp(r.standard_normal(ns(b - a + 0.2)), 300) * 0.25, a, 0.4)
    # the meeting room: a murmur
    P(G.babble(ST["oficial"] - ST["reuniao"] + 0.2, r, 140, 1.0), ST["reuniao"], 0.16)
    # hook: shh, the stamp, the lobster pops
    P(shh(r), C["psiu"] + 0.02, 0.5)
    P(stamp_thunk(r), C["guerra0"], 0.85); P(pop(r, 1100), C["lagosta0"], 0.45)
    P(pop(r, 1600), C["motivo"], 0.4); P(pop(r, 1100), C["ridiculo"], 0.45)
    # 1961, the flag, the lobster, the map
    P(pop(r, 1200), C["y1961"], 0.45); P(pop(r, 1000), C["barcos"], 0.4); P(pop(r, 1300), C["pescam"] + 0.1, 0.4); P(pop(r, 900), C["pernambuco"], 0.45)
    # OURS: the stamp, the flag
    P(stamp_thunk(r), C["nossa3"], 0.85); P(pop(r, 1000), C["nossa3"] + 0.15, 0.35)
    # SWIMS: a splash, the bubble; anyone can fish it: the lobster pops
    P(G.splash_big(r), C["nada4"], 0.25); P(pop(r, 1200), C["nada4"], 0.45); P(pop(r, 1400), C["pescar4"] - 0.2, 0.4)
    # WALKS: the bubble; little steps
    P(pop(r, 1200), C["anda5"], 0.45)
    t_ = ST["anda"] + 0.1
    while t_ < ST["plataforma"] - 0.1: P(tick(r), t_, 0.18, 0.2 * np.sin(t_ * 5)); t_ += 0.17
    # the shelf map: the page
    P(page_flip(r), ST["plataforma"] + 0.05, 0.7)
    # the meeting: the bubbles ANDA / NADA
    P(pop(r, 1200), C["anda6"], 0.45); P(pop(r, 1000), C["nada6"], 0.45)
    # the hops: boings; the kangaroo, the stamp
    P(pop(r, 1100), C["peixe"], 0.45)
    P(pop(r, 1300), C["canguru"], 0.45); P(stamp_thunk(r), C["ave"], 0.85); P(gasp(r, 3), C["ave"] + 0.15, 0.35)
    # the catch: the magnifier; SAIU DO PAPEL: the page and the stamp
    P(pop(r, 1500), C["detalhe"], 0.4); P(page_flip(r), ST["papel"] + 0.05, 0.6); P(stamp_thunk(r), C["papel"], 0.85)
    # 1963: the year; the warship: the stamp
    P(pop(r, 1200), C["y1963"], 0.45); P(stamp_thunk(r), C["guerra10"], 0.85)
    # Brazil? the question mark; the Navy: the title
    P(pop(r, 1600), C["brasil11"], 0.4); P(pop(r, 1100), C["marinha11"], 0.45)
    # CARNAVAL: the whistle (apito), confetti poppers, the ribbon
    P(ref_whistle(0.5, r), C["carnaval"] + 0.02, 0.45); P(popper(r), C["carnaval"], 0.45); P(pop(r, 1100), C["carnaval"], 0.4)
    # the paper; NÃO: the stamp
    P(page_flip(r), ST["avisou"] + 0.05, 0.7); P(stamp_thunk(r), C["nao12"], 0.85)
    # shots? the question; NENHUM TIRO: the stamp
    P(pop(r, 1600), C["tiro13"], 0.4); P(stamp_thunk(r), C["nenhum"], 0.85)
    # the agreement: the page, the pen signing
    P(page_flip(r), ST["acordo"] + 0.05, 0.7); P(scribble(0.6, r), C["acordo"] + 0.1, 0.45); P(scribble(0.5, r), C["acordo"] + 0.6, 0.4)
    # the fleet: the title
    P(pop(r, 1100), C["vinte"], 0.45)
    # no shots: the stamp; the dinner: cheers, a clink
    P(stamp_thunk(r), C["tiro16"], 0.8); P(cheer(1.6, r, people=8), C["lagosta16"], 0.35); P(G.clink(r), C["todo"], 0.4)
    # the question: the bubble, the comment pop
    P(pop(r, 1500), C["voce"] + 0.1, 0.4); P(pop(r, 900), C["comenta"] - 0.25, 0.45)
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
