#!/usr/bin/env python3
"""Stems for "O macaco que quase virou prefeito" (stems only; levels are set by mix.py):
  work/music.wav  a carnival "marchinha" in C (126 bpm): tuba oompah, horn stabs, caixa, trumpet-ish melody + glockenspiel.
                  Rally fanfare, a grumpy tuba walk at the zoo, a drumroll into the 400.000, a dead stop on NULO and a
                  sad-trombone "wah-wah" on "claro", fanfare for the record book, then a slow music-box lullaby for the
                  mourning and a tiny two-note button after the statue's wink.
  work/sfx.wav    rally crowd, birds, slide whistle wind-up, whooshes, splats, scribble, counter ticks + ding, boing,
                  the stamp, page + sparkle, confetti pop, the flag rope and flutter, swing creak, the wink ting.
Cue times come from the picture (work/timeline.json, written by the page from story.js).
"""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place, widen,
                 read_wav, write_wav, make_ir, convolve_st)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda *p: os.path.join(ROOT, "work", *p)
voice, sr = read_wav(W("voice.wav"))
assert sr == SR
N = voice.shape[1]
DUR = N / SR
TL = json.load(open(W("timeline.json")))
C = TL["cues"]
CUTS = C["cuts"]
norm = lambda x: x / (np.max(np.abs(x)) + 1e-12)


def kick(vel=0.8, r=None, dur=0.38):
    r = r or rng(0)
    t = tt(dur)
    y = np.sin(phase(50 + 80 * np.exp(-t / 0.03))) * np.exp(-t / 0.14) + 0.2 * lp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.005)
    return fades(y * vel, 0.0005, 0.03)


# ================================================================================ music
BPM = 126.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
PROG = ["C", "G7", "G7", "C", "C", "F", "G7", "C"]
ROOTN = {"C": 36, "G7": 43, "F": 41}
FIFTH = {"C": 43, "G7": 38, "F": 36}
HORN = {"C": [60, 64, 67], "G7": [59, 65, 67], "F": [60, 65, 69]}
# cheeky marchinha tune (beat, midi, beats) per bar of the 8-bar progression
TUNE = [[(0, 72, 0.5), (0.5, 74, 0.5), (1, 76, 1), (2, 72, 1), (3, 67, 1)],
        [(0, 71, 0.5), (0.5, 72, 0.5), (1, 74, 1), (2, 71, 1), (3, 67, 1)],
        [(0, 74, 0.5), (0.5, 76, 0.5), (1, 77, 1), (2, 74, 1), (3, 71, 1)],
        [(0, 72, 1.5), (2, 67, 0.5), (2.5, 69, 0.5), (3, 71, 1)],
        [(0, 72, 0.5), (0.5, 74, 0.5), (1, 76, 1), (2, 79, 1), (3, 76, 1)],
        [(0, 77, 0.5), (0.5, 76, 0.5), (1, 74, 1), (2, 72, 1), (3, 69, 1)],
        [(0, 71, 0.5), (0.5, 72, 0.5), (1, 74, 1), (2, 77, 1), (3, 71, 1)],
        [(0, 72, 2), (2, 67, 0.5), (2.5, 64, 0.5), (3, 60, 1)]]


def band(m, r, t0, t1, full=True, tune=True, horns=True, drums=True, tuba_vel=0.75, gain=1.0):
    """the marchinha from t0 to t1 (bar grid anchored at 0); full=False -> lighter"""
    b0 = int(np.floor(t0 / BAR))
    for b in range(b0, int(np.ceil(t1 / BAR)) + 1):
        bt = b * BAR
        ch = PROG[b % 8]
        for k in range(4):
            tk = bt + k * BEAT
            if tk < t0 - 1e-6 or tk >= t1:
                continue
            if k in (0, 2):
                place(m, brass(m2f(ROOTN[ch] if k == 0 else FIFTH[ch]), BEAT * 0.8, tuba_vel, r, "tuba"), tk, 0.9 * gain)
                if drums:
                    place(m, kick(0.6 if full else 0.4, r), tk, gain)
            else:
                if horns:
                    for n, pn in zip(HORN[ch], (-0.3, 0.0, 0.3)):
                        place(m, pan(brass(m2f(n), BEAT * 0.35, 0.55 if full else 0.35, r, "stab"), pn), tk, 0.42 * gain)
                if drums:
                    place(m, pan(snare(0.4 if full else 0.25, r, dur=0.22), 0.15), tk, gain)
            if drums:  # caixa sixteenths, accent on the "e"
                for j in range(4):
                    tj = tk + j * BEAT / 4
                    if t0 <= tj < t1:
                        place(m, pan(snare(0.12 + (0.08 if j == 1 else 0), r, dur=0.09, snappy=1.3), 0.25), tj, 0.7 * gain)
        if tune:
            for beat, note, d in TUNE[b % 8]:
                tn = bt + beat * BEAT
                if t0 <= tn < t1:
                    place(m, pan(brass(m2f(note), d * BEAT * 0.9, 0.6 if full else 0.45, r, "horn", scoop=-10), -0.1), tn, 0.55 * gain)
                    place(m, pan(glock(m2f(note + 12), 0.28, r, dur=1.0), 0.2), tn, 0.6 * gain)


def build_music():
    r = rng(1988)
    m = np.zeros((2, N))
    zoo, throws, campaign, ballot, count = CUTS[1], CUTS[2], CUTS[5], CUTS[6], CUTS[7]
    podium, nulo, book, sad = CUTS[8], C["stamp"], CUTS[10], C["sad"]
    # rally fanfare + band
    for n, pn in zip([60, 64, 67, 72], (-0.3, -0.1, 0.1, 0.3)):
        place(m, pan(brass(m2f(n), 0.42, 0.9, r, "stab"), pn), 0.0, 0.7)
    place(m, pan(cymbal(0.35, r, dur=1.6), 0.2), 0.0)
    band(m, r, 0.48, zoo)
    # the zoo: grumpy tuba walk with light caixa
    walk = [36, 38, 40, 41, 43, 41, 40, 38]
    k = 0
    t = zoo
    while t < throws:
        place(m, brass(m2f(walk[k % 8]), BEAT * 0.7, 0.7, r, "tuba"), t, 0.9)
        if k % 2 == 1:
            place(m, pan(snare(0.18, r, dur=0.15), 0.2), t)
        k += 1
        t += BEAT
    place(m, brass(m2f(31), 0.5, 0.9, r, "tuba", fall=-3), C["mau"] - 0.02, 0.9)  # "hmph"
    # the throws: band, lighter
    band(m, r, throws, campaign, full=False, tune=False)
    # the campaign: the full band
    band(m, r, campaign, ballot)
    # the ballot: glockenspiel tune over a soft tuba
    band(m, r, ballot, count, full=False, horns=False, drums=False, tuba_vel=0.5)
    # the count: drumroll from "Resultado" up to the number, ta-da, then the band
    for tk, v in snare_roll(C["resultado"], C["roll1"], 0.1, 0.55, r, rate=26.0):
        place(m, pan(snare(v, r, dur=0.12, buzz=True), 0.1), tk)
    for n, pn in zip([60, 64, 67, 72, 76], (-0.35, -0.15, 0, 0.15, 0.35)):
        place(m, pan(brass(m2f(n), 0.9, 0.95, r, "stab"), pn), C["roll1"], 0.75)
    place(m, pan(cymbal(0.55, r, dur=2.2), 0.0), C["roll1"])
    band(m, r, C["roll1"] + 0.95, nulo)
    # everything so far stops dead on the stamp (reverb included)
    m = m + 0.2 * convolve_st(m, make_ir(1.2, 9, pre=0.012, hf=1.3))[:, :N]
    a = ns(nulo - 0.01)
    m[:, a:a + ns(0.012)] *= np.linspace(1, 0, ns(0.012))[None, :]
    m[:, a + ns(0.012):] = 0
    m2 = np.zeros((2, N))
    # "claro": sad trombone
    for i, n in enumerate([55, 54, 53, 52]):
        place(m2, pan(brass(m2f(n), 0.28 if i < 3 else 0.7, 0.6, r, "horn", fall=-2 if i == 3 else 0), -0.1), C["claro"] + i * 0.2, 0.7)
    # the record book: fanfare and the band, a big chord on "mundo"
    band(m2, r, book, sad)
    for n, pn in zip([60, 64, 67, 72], (-0.3, -0.1, 0.1, 0.3)):
        place(m2, pan(brass(m2f(n), 0.6, 0.95, r, "stab"), pn), C["mundo"], 0.7)
    place(m2, pan(cymbal(0.45, r, dur=1.8), 0.0), C["mundo"])
    m2 = m2 + 0.2 * convolve_st(m2, make_ir(1.2, 9, pre=0.012, hf=1.3))[:, :N]
    a = ns(sad - 0.01)
    m2[:, a:a + ns(0.25)] *= np.linspace(1, 0, ns(0.25))[None, :]
    m2[:, a + ns(0.25):] = 0
    m3 = np.zeros((2, N))
    # mourning: slow music box lullaby (the tune at half speed) over a soft pad
    slow = [72, 67, 69, 71, 72, 74, 72, 67, 65, 67, 69, 71, 72, 71, 69, 67]
    t, i = sad + 0.25, 0
    while t < DUR - 0.6:
        place(m3, pan(musicbox(m2f(slow[i % len(slow)] + 12), 0.45, r, dur=2.2), 0.1 * np.sin(i)), t, 0.7)
        t += BEAT * 2 if i % 4 != 3 else BEAT * 3
        i += 1
    place(m3, pad([m2f(48), m2f(55), m2f(64)], DUR - sad - 0.3, 0.35, r, att=1.5, rel=0.3, warm=700), sad + 0.1)
    # the button after the wink
    place(m3, brass(m2f(43), 0.16, 0.8, r, "tuba"), C["wink"] + 0.32, 0.8)
    place(m3, brass(m2f(36), 0.3, 0.85, r, "tuba"), C["wink"] + 0.52, 0.8)
    m3 = m3 + 0.25 * convolve_st(m3, make_ir(1.6, 5, pre=0.015, hf=1.2))[:, :N]
    m_stop = m + m2 + m3
    return fades(m_stop, 0.005, 0.15)


# ================================================================================ sfx
def slide_whistle(dur, f0, f1, r):
    t = tt(dur)
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.012 * np.sin(TAU * 6 * t))
    y = np.sin(phase(f)) + 0.08 * lp(r.standard_normal(len(t)), 3000)
    return fades(y * np.minimum(1, t / 0.03), 0.01, 0.06)


def splat_snd(r, big=1.0):
    d = 0.45
    t = tt(d)
    nz = r.standard_normal(len(t))
    wet = bp(nz, 300, 3200, 2) * np.exp(-t / (0.05 * big)) * 1.2
    thump = np.sin(phase(110 * (1 + 0.8 * np.exp(-t / 0.02)))) * np.exp(-t / 0.06)
    drops = np.zeros(len(t))
    for _ in range(6):
        i = int(r.uniform(0.04, 0.3) * SR)
        L = int(0.02 * SR)
        drops[i:i + L] += hp(r.standard_normal(L), 1200) * np.exp(-np.arange(L) / (L / 4)) * r.uniform(0.2, 0.5)
    return fades(wet + 0.9 * thump + drops, 0.0005, 0.05)


def scribble(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    strokes = 0.5 + 0.5 * np.sin(TAU * 7.5 * t + 2 * np.sin(TAU * 1.3 * t))
    return bp(colored(n, r, 0.2), 1800, 7000, 2) * strokes ** 2 * 0.8


def tick(r):
    d = 0.03
    return modal(d, [(3200, 1.0, 0.004), (5100, 0.5, 0.003)], r)


def boing(r):
    d = 0.7
    t = tt(d)
    f = 180 + 140 * np.sin(TAU * 11 * t) * np.exp(-t / 0.25) + 120 * np.exp(-t / 0.08)
    return fades(np.sin(phase(f)) * np.exp(-t / 0.3), 0.002, 0.08)


def stamp_thunk(r):
    d = 0.5
    t = tt(d)
    body = modal(d, [(95, 1.0, 0.09), (190, 0.6, 0.05), (420, 0.35, 0.03), (900, 0.2, 0.015)], r)
    click = hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.003) * 0.8
    paper = bp(r.standard_normal(len(t)), 1500, 6000, 1) * np.exp(-t / 0.04) * 0.5
    return fades(body + click + paper, 0.0003, 0.08)


def popper(r):
    d = 0.9
    t = tt(d)
    pop = (hp(r.standard_normal(len(t)), 800) * np.exp(-t / 0.006) + np.sin(phase(300 * np.exp(-t / 0.02) + 120)) * np.exp(-t / 0.03)) * 1.0
    rustle = bp(r.standard_normal(len(t)), 2500, 9000, 1) * np.exp(-t / 0.35) * 0.35 * (t > 0.03)
    return fades(pop + rustle, 0.0003, 0.1)


def page_flip(r):
    d = 0.35
    t = tt(d)
    return fades(bp(r.standard_normal(len(t)), 1200, 7000, 1) * np.sin(np.pi * t / d) ** 2 * (0.6 + 0.4 * np.sin(TAU * 18 * t)), 0.005, 0.05)


def ting(r, notes, vel=0.5, gap=0.07):
    y = np.zeros(ns(2.0))
    for k, n in enumerate(notes):
        g = glock(m2f(n), vel, r, dur=1.6)
        i = ns(k * gap)
        y[i: i + len(g)] += g[: len(y) - i]
    return y


def build_sfx():
    r = rng(400000)
    s = np.zeros((2, N))
    wh = lambda t, g=0.3, d=0.8, lo=300, hi=2200: place(s, G.whoosh(d, r, peak=d / 2, f_lo=lo, f_hi=hi, tail=0.25), t - d / 2 + 0.1, g)
    # 1. rally crowd: applause + hurrahs under the hook
    ap = G.applause(CUTS[1] + 0.5, r, people=40)
    place(s, fades(ap, 0.05, 0.5), 0.0, 0.16)
    for t0, kid in ((0.35, False), (1.4, True), (3.0, False)):
        place(s, pan(G.hurrah(r, 170 if not kid else 300, 1.0, kid=kid), -0.4 if kid else 0.35), t0, 0.07)
    # 2. zoo ambience
    place(s, pan(G.bird_chirps(CUTS[5] - CUTS[1], r, density=0.9, kind="sparrow"), 0.35), CUTS[1], 0.08)
    wh(CUTS[1], 0.22)
    # 3. wind-up, throw, splats
    place(s, pan(slide_whistle(0.42, 520, 1250, r), 0.1), C["windup"], 0.1)
    wh(C["throw"] + 0.05, 0.32, 0.5, 600, 3000)
    place(s, splat_snd(r, 1.3), C["lensHit"], 0.5)
    place(s, pan(splat_snd(r, 1.0), 0.2), C["hit1"], 0.55)
    wh(C["poopThrow"] + 0.1, 0.22, 0.45, 600, 3000)
    place(s, pan(splat_snd(r, 1.0), -0.1), C["hit2"], 0.55)
    place(s, pan(slide_whistle(0.3, 600, 1300, r), 0.1), C["polThrow"] - 0.3, 0.08)
    wh(C["polThrow"] + 0.2, 0.25, 0.5, 600, 3000)
    place(s, splat_snd(r, 1.5), C["polHit"], 0.52)
    place(s, pan(slide_whistle(0.7, 900, 300, r), 0.0), C["polHit"] + 0.18, 0.09)
    # 4. the magazine slaps in, posters
    place(s, pan(page_flip(r), 0.1), C["cover"] - 0.05, 0.45)
    place(s, stamp_thunk(r) * 0.35, C["cover"] + 0.1, 0.4)
    wh(C["posters"] + 0.2, 0.25)
    # 5. the ballot: scribble while the name is written
    wh(CUTS[6], 0.22)
    place(s, pan(scribble(C["write1"] - C["write0"], r), 0.1), C["write0"], 0.32)
    # 6. the count: ticks accelerating with the counter, a ding at 400.000
    wh(CUTS[7], 0.22)
    t = C["roll0"]
    while t < C["roll1"]:
        place(s, pan(tick(r), 0.0), t, 0.18)
        k = (t - C["roll0"]) / (C["roll1"] - C["roll0"])
        t += 0.03 + 0.11 * k ** 2
    place(s, ting(r, [96, 100], 0.6, 0.05), C["roll1"], 0.4)
    # 7. podium: the hop
    wh(CUTS[8], 0.22)
    place(s, pan(boing(r), 0.2), C["hop"], 0.4)
    # 8. NULO
    place(s, stamp_thunk(r), C["stamp"], 0.55)
    # 9. the book: page + sparkle, confetti pop on "mundo"
    place(s, page_flip(r), C["book"], 0.45)
    place(s, ting(r, [88, 91, 96], 0.45, 0.06), C["book"] + 0.25, 0.3)
    place(s, popper(r), C["mundo"] - 0.02, 0.42)
    # 10. dusk: breeze, swing creak, the flag rope and flutter
    bz = G.breeze(DUR - C["sad"], r, level=1.0, gust=0.25, bright=700)
    place(s, fades(bz, 1.0, 0.4), C["sad"], 0.09)
    for t0 in (C["sad"] + 0.6, C["sad"] + 1.9):
        place(s, pan(G.swing_squeak(r, 0.4, True), 0.3), t0, 0.06)
    place(s, pan(G.flag_flutter(C["statue"] - CUTS[12] + 0.3, r), -0.2), CUTS[12], 0.09)
    place(s, pan(G.creak(C["flag1"] - C["flag0"], r, 60, 80, rough=0.08), -0.3), C["flag0"], 0.12)
    # 11. the wink
    place(s, ting(r, [98, 103], 0.55, 0.08), C["wink"], 0.35)
    return fades(s, 0.002, 0.12)


if __name__ == "__main__":
    mus = build_music()
    write_wav(W("music.wav"), norm(mus) * 0.9)
    sfx = build_sfx()
    write_wav(W("sfx.wav"), norm(sfx) * 0.9)
    print(f"stems: {N} samples = {DUR:.3f} s")
