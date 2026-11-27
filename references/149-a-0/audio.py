#!/usr/bin/env python3
"""Stems for "149 a 0" (stems only; levels are set by mix.py):
  work/music.wav  a bright Malagasy-flavoured 12/8 groove in G (salegy feel: picked guitar arpeggios, bouncy bass, shaker,
                  rim, claps, a marimba tune) with stings on the story beats: the 149 roll and stab, "dun dun DUN" on
                  "absurda", a tense previous round, a fanfare for the champions, a deflating last round, sneaky
                  pizzicato for the plan, suspense at kick-off, the groove bursting on the first own goal, rising stabs on
                  each "de novo", a drumroll into 149, a news sting, a music-box 1885, a regal record book, a fife and
                  drone for Scotland, stern brass for the federation, a sad trombone, and a level-up arpeggio to end.
  work/sfx.wav    stadium crowd bed (cut with the picture), cheers, the referee's whistle, kicks, net swishes, crowd
                  groans, counter ticks, popcorn, poof, slide whistle, yawn, paper rip, marker, gulp, wink tings, ball
                  whooshes, question-mark pops, newspaper slap, glass crack, stamps, gavel, page, chalk, sparkles.
Cue times come from the picture (work/timeline.json, written by the page from story.js).
"""
import json
import os
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place,
                 read_wav, write_wav, make_ir, convolve_st, reson)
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
CUTS = C["cuts"] + [DUR]
SETS = C["sets"]
norm = lambda x: x / (np.max(np.abs(x)) + 1e-12)
ST = dict(C["starts"])
NAMES = C["names"]
# v1 shot numbers -> v2 shot names (the middle of the film kept its shots; the opening is new)
V1 = {3: "fans", 4: "map", 5: "prev", 6: "pen", 7: "trophy", 8: "champ", 9: "last", 10: "plan", 11: "protest", 12: "trio", 13: "kick",
      14: "kick2", 15: "goal", 16: "dn1", 17: "dn2", 18: "dn3", 19: "watch", 20: "parado", 21: "confused", 22: "pile", 23: "news",
      24: "plaque", 25: "y1885", 26: "book", 27: "scot", 28: "fed", 29: "coach", 30: "cap", 31: "sad", 32: "bench", 33: "final"}
S_ = lambda k: ST[V1[k]]  # start of the v1-numbered shot


def kick(vel=0.8, r=None, dur=0.36):
    r = r or rng(0)
    t = tt(dur)
    y = np.sin(phase(48 + 85 * np.exp(-t / 0.028))) * np.exp(-t / 0.13) + 0.2 * lp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.005)
    return fades(y * vel, 0.0005, 0.03)


def shaker(vel=0.5, r=None):
    r = r or rng(0)
    d = 0.07
    t = tt(d)
    e = (1 - np.exp(-t / 0.006)) * np.exp(-t / 0.022)
    return hp(r.standard_normal(len(t)), 5200) * e * vel


def clap(vel=0.6, r=None):
    r = r or rng(0)
    d = 0.22
    t = tt(d)
    nz = bp(r.standard_normal(len(t)), 900, 5200, 2)
    e = np.zeros(len(t))
    for k, dt in enumerate((0.0, 0.009, 0.019)):
        e += np.where(t >= dt, np.exp(-(t - dt) / (0.006 if k < 2 else 0.05)), 0) * (0.7 if k < 2 else 1.0)
    return nz * e * vel


def rim(vel=0.6, r=None):
    r = r or rng(0)
    return modal(0.09, [(1650, 1.0, 0.012), (2900, 0.5, 0.008), (520, 0.4, 0.02)], r) * vel


def marimba(f, vel=0.6, r=None, dur=0.7):
    r = r or rng(0)
    t = tt(dur)
    y = modal(dur, [(f, 1.0, 0.42 * (440 / f) ** 0.3), (f * 3.93, 0.22 * vel, 0.07), (f * 9.8, 0.05 * vel, 0.015)], r)
    y += lp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.002) * 0.08
    return fades(y * vel, 0.0008, 0.05)


_cache = {}
def cached(key, fn):
    if key not in _cache:
        _cache[key] = fn()
    return _cache[key]


# ================================================================================ the groove (12/8, G major)
BPM = 132.0
BEAT = 60.0 / BPM          # dotted quarter
TRI = BEAT / 3             # triplet eighth
BAR = 4 * BEAT
PROG = ["G", "C", "D", "G"]
BASS = {"G": 43, "C": 48, "D": 50, "A": 45, "Em": 40}
FIF = {"G": 50, "C": 43, "D": 45, "A": 52, "Em": 47}
GTR = {"G": [67, 71, 74], "C": [67, 72, 76], "D": [66, 69, 74], "A": [69, 73, 76], "Em": [64, 67, 71]}
ARP = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1]
# marimba tune: (triplet, midi, length in triplets) per bar of the 4-bar progression
TUNE = [[(0, 74, 2), (2, 76, 1), (3, 79, 2), (5, 76, 1), (6, 74, 3), (9, 71, 1.5), (10.5, 74, 1.5)],
        [(0, 76, 2), (2, 74, 1), (3, 72, 2), (5, 71, 1), (6, 72, 3), (9, 76, 3)],
        [(0, 78, 2), (2, 76, 1), (3, 74, 2), (5, 72, 1), (6, 74, 3), (9, 69, 3)],
        [(0, 71, 2), (2, 74, 1), (3, 79, 3), (6, 74, 2), (8, 71, 1), (9, 67, 3)]]


def groove(m, r, t0, t1, anchor, lead=True, gtr=True, bass=True, drums=True, gain=1.0, half=False):
    """the band from t0 to t1, bar grid anchored at `anchor`"""
    b0 = int(np.floor((t0 - anchor) / BAR)) - 1
    for b in range(b0, int(np.ceil((t1 - anchor) / BAR)) + 1):
        bt = anchor + b * BAR
        ch = PROG[b % 4]
        nxt = PROG[(b + 1) % 4]
        for k in range(12):
            tk = bt + k * TRI
            if tk < t0 - 1e-6 or tk >= t1:
                continue
            on = k % 3 == 0
            if drums:
                place(m, pan(shaker(0.5 if on else (0.38 if k % 3 == 2 else 0.25), r), 0.35), tk, 0.55 * gain)
                if k in ((0,) if half else (0, 6)) or (k == 10 and not half):
                    place(m, kick(0.75 if k == 0 else 0.6, r), tk, 0.9 * gain)
                if k in ((6,) if half else (3, 9)):
                    place(m, pan(rim(0.7, r), -0.15), tk, 0.5 * gain)
                if k == 9 and not half:
                    place(m, pan(clap(0.6, r), 0.1), tk, 0.45 * gain)
            if gtr:
                n = GTR[ch][ARP[k]] + (12 if k in (5, 11) else 0)
                g = cached(("g", n), lambda: pluck(m2f(n), 0.7, rng(n), dur=0.32, bright=0.8, pos=0.11))
                place(m, pan(g * (1.0 if on else 0.75), -0.35 if k % 2 else -0.1), tk, 0.42 * gain)
            if bass and k in (0, 5, 6, 9, 11):
                if k == 11:
                    note = BASS[nxt] - 1 if BASS[nxt] - 1 != BASS[ch] else BASS[nxt] + 2
                else:
                    note = {0: BASS[ch], 5: FIF[ch], 6: BASS[ch] + 12, 9: FIF[ch]}[k]
                if half and k not in (0, 6):
                    continue
                b_ = cached(("b", note), lambda: pluck(m2f(note), 0.9, rng(note + 7), dur=0.42, bright=0.25, pos=0.2))
                place(m, b_, tk, 0.75 * gain)
        if lead:
            for tri, note, d in TUNE[b % 4]:
                tn = bt + tri * TRI
                if t0 <= tn < t1:
                    mk = cached(("m", note), lambda: marimba(m2f(note), 0.7, rng(note)))
                    place(m, pan(mk, 0.15), tn, 0.6 * gain)
                    if d >= 3:  # a held note gets a soft double an octave down
                        place(m, pan(cached(("m", note - 12), lambda: marimba(m2f(note - 12), 0.5, rng(note - 12))), -0.1), tn, 0.35 * gain)


def stab(m, r, t, notes, vel=0.9, gain=0.7, dur=0.5, cym=0.0, timp=None):
    for n, pn in zip(notes, np.linspace(-0.35, 0.35, len(notes))):
        place(m, pan(brass(m2f(n), dur, vel, r, "stab"), pn), t, gain)
    if cym:
        place(m, pan(cymbal(cym, r, dur=2.0), 0.0), t)
    if timp:
        place(m, timpani(m2f(timp), 0.9, r, dur=1.6), t, 0.8)


def roll(m, r, t0, t1, v0=0.1, v1=0.6, gain=1.0):
    for tk, v in snare_roll(t0, t1, v0, v1, r, rate=26.0):
        place(m, pan(snare(v, r, dur=0.12, buzz=True), 0.1), tk, gain)


def stop(x, t, fade=0.012):
    a = ns(t)
    if a >= x.shape[1]:
        return x
    k = ns(fade)
    x[:, a:a + k] *= np.linspace(1, 0, min(k, x.shape[1] - a))[None, :]
    x[:, a + k:] = 0
    return x


def sneaky(m, r, t0, t1, gain=1.0, stomp=False):
    """tiptoe pizzicato in E minor (two-beat cells), muted rim on the off-beats"""
    cell = [(0, 40), (1, 43), (2, 45), (3, 46), (4, 47), (6, 45), (7, 43), (8, 40), (9, 47), (10, 46), (11, 45)]
    b0 = int(np.floor((t0 - S_(10)) / BAR)) - 1
    for b in range(b0, int(np.ceil((t1 - S_(10)) / BAR)) + 1):
        bt = S_(10) + b * BAR
        for tri, nmid in cell:
            tn = bt + tri * TRI
            if t0 <= tn < t1:
                p_ = cached(("pz", nmid), lambda: pluck(m2f(nmid + 12), 0.8, rng(nmid), dur=0.22, bright=0.35, pos=0.25))
                place(m, pan(p_, -0.1 if tri % 2 else 0.12), tn, 0.7 * gain)
        for k in (1, 4, 7, 10):
            tk = bt + k * TRI
            if t0 <= tk < t1:
                place(m, pan(rim(0.45, r), 0.25), tk, 0.35 * gain)
        if stomp:
            for k in (0, 3, 6, 9):
                tk = bt + k * TRI
                if t0 <= tk < t1:
                    place(m, kick(0.9, r), tk, 1.0 * gain)
                    if k in (3, 9):
                        place(m, pan(clap(0.8, r), 0.0), tk, 0.6 * gain)


def build_music():
    r = rng(1490)
    m = np.zeros((2, N))
    # ---- A. frozen time: a low pad and a trembling high note under the whisper; a riser into the ball hitting the lens
    HIT = C["hit"]
    place(m, pad([m2f(40), m2f(47)], HIT - 0.1, 0.32, r, att=0.25, rel=0.08, warm=520), 0.0)
    place(m, pan(vibes(m2f(71), 0.4, r, dur=HIT, trem=7.5, trem_depth=0.6), 0.2), 0.05, 0.42)
    rev = cymbal(0.5, r, dur=1.0)[::-1]
    place(m, pan(rev, 0.0), HIT - len(rev) / SR, 0.55)
    roll(m, r, C["rel"] - 0.5, HIT, 0.05, 0.7, 0.85)
    m = stop(m, HIT - 0.005, 0.005)
    # ---- B-C. the hit: the band bursts in, rising stabs on the three own goals
    mA = np.zeros((2, N))
    stab(mA, r, HIT, [55, 59, 62, 67, 71], 1.0, 0.8, 0.7, cym=0.7, timp=43)
    groove(mA, r, HIT + 0.01, ST["slam"], HIT, lead=True)
    for t_, ch in ((C["hitC1"], [55, 59, 62, 67]), (C["hitC2"], [57, 61, 64, 69]), (C["hitC3"], [59, 63, 66, 71])):
        stab(mA, r, t_, ch, 0.95, 0.55, 0.35, cym=0.3)
    mA = stop(mA, ST["slam"] + 0.03, 0.04)
    # ---- D. the scoreboard slams to 149: a roll and the big chord; the groove carries the wink
    mB = np.zeros((2, N))
    L149 = C["land149"]
    roll(mB, r, C["t149h"], L149, 0.1, 0.8, 1.0)
    stab(mB, r, L149, [55, 59, 62, 67, 71, 74], 1.0, 0.85, 0.8, cym=0.7, timp=43)
    groove(mB, r, L149 + 0.01, C["absurda"], L149, lead=True, gain=0.9)
    m = m + mA + mB
    m = stop(m, C["absurda"] - 0.03, 0.03)
    # ---- "absurda": dun dun DUN, a held low chord
    m2 = np.zeros((2, N))
    for i, (dt, n) in enumerate(((0.0, 43), (0.22, 43), (0.45, 39))):
        place(m2, brass(m2f(n), 0.18 if i < 2 else 0.9, 0.95, r, "tuba", fall=-1.5 if i == 2 else 0), C["absurda"] + dt, 0.9)
        place(m2, brass(m2f(n + 12), 0.18 if i < 2 else 0.9, 0.85, r, "horn"), C["absurda"] + dt, 0.55)
        place(m2, timpani(m2f(n), 0.8 if i < 2 else 1.0, r, dur=1.4), C["absurda"] + dt, 0.7)
    place(m2, pad([m2f(43), m2f(50), m2f(58)], S_(4) - C["absurda"] - 0.6, 0.35, r, att=0.4, rel=0.3, warm=600), C["absurda"] + 0.5)
    # ---- 4. the map: a light travel motif (marimba arpeggios) + a ding on the pin
    t = S_(4) + 0.05
    seq = [67, 71, 74, 79, 74, 71]
    i = 0
    while t < S_(5) - 0.05:
        place(m2, pan(marimba(m2f(seq[i % 6]), 0.55, r), 0.2 * np.sin(i)), t, 0.5)
        t += TRI
        i += 1
    place(m2, pan(glock(m2f(91), 0.6, r, dur=1.4), 0.1), C["mada"], 0.5)
    place(m2, pan(glock(m2f(95), 0.55, r, dur=1.2), -0.1), C["y2002"], 0.45)
    m2 = stop(m2, S_(5) - 0.02, 0.02)
    # ---- 5-7. the previous round: tense toms + minor pad, whistle hit, the poof's sad glock
    m3 = np.zeros((2, N))
    place(m3, pad([m2f(40), m2f(47), m2f(55)], S_(8) - S_(5) - 0.3, 0.4, r, att=0.3, rel=0.25, warm=700), S_(5))
    t, i = S_(5), 0
    while t < C["titulo"] - 0.05:
        place(m3, pan(snare(0.22 + 0.12 * (i % 3 == 0), r, dur=0.1, snappy=0.6), 0.1), t, 0.6)
        if i % 6 == 0:
            place(m3, timpani(m2f(40), 0.6, r, dur=0.8), t, 0.6)
        t += TRI
        i += 1
    stab(m3, r, C["pen"], [52, 55, 58, 64], 0.95, 0.6, 0.35, cym=0.4)
    for k, n in enumerate((83, 81, 79, 76)):
        place(m3, pan(glock(m2f(n), 0.55, r, dur=1.4), 0.1), C["titulo"] + 0.15 + k * 0.17, 0.5)
    m3 = stop(m3, S_(8) - 0.02, 0.03)
    # ---- 8. the champions: fanfare + the groove with the tune
    m4 = np.zeros((2, N))
    A8 = C["campeao"]
    groove(m4, r, S_(8), S_(9), A8 - 2 * BEAT, lead=True)
    stab(m4, r, A8, [55, 59, 62, 67, 71, 74], 1.0, 0.75, 0.8, cym=0.6, timp=43)
    m4 = stop(m4, S_(9) + 0.05, 0.08)
    # ---- 9. the dead last round: deflate, a lazy half-time tuba
    m5 = np.zeros((2, N))
    t = S_(9) + 0.35
    for n in (43, 38, 43, 38, 41):
        if t >= S_(10) - 0.2:
            break
        place(m5, brass(m2f(n), 0.32, 0.55, r, "tuba"), t, 0.8)
        t += 2 * BEAT * 0.75
    place(m5, brass(m2f(36), 0.9, 0.5, r, "tuba", fall=-2), C["nada"], 0.75)
    m5 = stop(m5, S_(10) - 0.02, 0.05)
    # ---- 10-12. the plan: sneaky pizzicato; sting on "plano"; stomps for the protest; the wink
    m6 = np.zeros((2, N))
    sneaky(m6, r, S_(10), S_(11), 1.0)
    stab(m6, r, C["plano"], [52, 56, 59, 64], 0.95, 0.6, 0.45, cym=0.35)
    sneaky(m6, r, S_(11), S_(12), 1.0, stomp=True)
    sneaky(m6, r, S_(12), S_(13), 0.9)
    m6 = stop(m6, S_(13) - 0.02, 0.03)
    # ---- 13. kick-off: suspense (tremolo vibes + a timpani roll into the kick)
    m7 = np.zeros((2, N))
    place(m7, pan(vibes(m2f(74), 0.45, r, dur=C["chut"] - S_(13), trem=7.0, trem_depth=0.5), 0.15), S_(13) + 0.2, 0.45)
    place(m7, pad([m2f(50), m2f(57)], C["chut"] - S_(13) - 0.4, 0.3, r, att=0.8, rel=0.2, warm=500), S_(13))
    t = C["bola"] + 0.6
    while t < C["chut"] - 0.05:
        u = (t - C["bola"] - 0.6) / (C["chut"] - C["bola"] - 0.6)
        place(m7, timpani(m2f(38), 0.15 + 0.5 * u, r, dur=0.5), t, 0.5)
        t += 0.07
    # the ball's flight: snare roll into the first own goal, then the groove bursts in
    roll(m7, r, C["chut"], C["gol1"], 0.15, 0.7, 0.9)
    m7 = stop(m7, C["gol1"] + 0.01, 0.01)
    m8 = np.zeros((2, N))
    G1 = C["gol1"]
    stab(m8, r, G1, [55, 59, 62, 67, 71], 1.0, 0.75, 0.6, cym=0.6, timp=43)
    groove(m8, r, G1 + 0.01, S_(20), G1, lead=True)
    for t_, ch in ((C["n1"], [57, 61, 64, 69]), (C["n2"], [59, 63, 66, 71]), (C["n3"], [61, 65, 68, 73])):
        stab(m8, r, t_, ch, 0.9, 0.5, 0.35, cym=0.25)
    groove(m8, r, S_(20), S_(21), G1, lead=False, gain=0.85, half=True)
    m8 = stop(m8, S_(21) + 0.02, 0.06)
    # ---- 20. "sem entender nada": a puzzled low horn "huh?"
    m9 = np.zeros((2, N))
    for k, (dt, n, d) in enumerate(((0.12, 50, 0.3), (0.5, 49, 0.3), (0.9, 48, 0.7))):
        place(m9, brass(m2f(n), d, 0.6, r, "horn", scoop=-60, fall=0.6 if k == 2 else 0), S_(21) + dt, 0.55)
    place(m9, brass(m2f(55), 0.25, 0.6, r, "horn", scoop=-80), C["ent"] + 0.02, 0.45)
    place(m9, brass(m2f(59), 0.4, 0.6, r, "horn", scoop=-120, fall=1.5), C["ent"] + 0.3, 0.45)
    m9 = stop(m9, S_(22) - 0.02, 0.03)
    # ---- 21. the final whistle, a roll up to 149, the big chord, groove
    m10 = np.zeros((2, N))
    roll(m10, r, C["fim"] + 0.3, C["t149"], 0.08, 0.75, 1.0)
    stab(m10, r, C["t149"], [55, 59, 62, 67, 71, 74], 1.0, 0.8, 0.9, cym=0.7, timp=43)
    groove(m10, r, C["t149"], S_(23), C["t149"], lead=True)
    m10 = stop(m10, S_(23) - 0.02, 0.05)
    # ---- 22. the news sting
    m11 = np.zeros((2, N))
    for k, dt in enumerate((0.0, 0.14, 0.28)):
        stab(m11, r, S_(23) + dt, [62, 66, 69], 0.85, 0.5, 0.1)
    stab(m11, r, C["hist"] - 0.02, [55, 62, 67, 71], 1.0, 0.65, 0.7, cym=0.45, timp=43)
    place(m11, pad([m2f(55), m2f(62), m2f(67)], S_(24) - C["hist"] - 0.2, 0.3, r, att=0.2, rel=0.2), C["hist"] + 0.4)
    m11 = stop(m11, S_(24) - 0.02, 0.03)
    # ---- 23. the plaque: a held suspense note, a hit on the crack
    m12 = np.zeros((2, N))
    place(m12, pad([m2f(50), m2f(56)], C["queb"] - S_(24), 0.35, r, att=0.3, rel=0.05, warm=600), S_(24))
    place(m12, timpani(m2f(38), 1.0, r, dur=1.6), C["queb"], 0.8)
    place(m12, brass(m2f(38), 0.5, 0.9, r, "tuba"), C["queb"], 0.6)
    m12 = stop(m12, S_(25) - 0.02, 0.05)
    # ---- 24. 1885: a music-box waltz
    m13 = np.zeros((2, N))
    waltz = [(0, 79), (1, 74), (2, 71), (3, 76), (4, 72), (5, 67), (6, 74), (7, 71), (8, 66), (9, 67), (10, 71), (11, 74)]
    q = 0.42
    for k, n in waltz:
        tn = S_(25) + 0.05 + k * q / 1.5
        if tn < S_(26) - 0.1:
            place(m13, pan(musicbox(m2f(n + 12), 0.5, r, dur=1.6), 0.15 * np.sin(k)), tn, 0.6)
        if k % 3 == 0 and tn < S_(26) - 0.1:
            place(m13, pan(musicbox(m2f(43 + 12 * 2 if k % 6 == 0 else 50 + 12), 0.35, r, dur=1.6), -0.2), tn, 0.4)
    m13 = stop(m13, S_(26) - 0.02, 0.1)
    # ---- 25. the record book: fanfare on "Guinness", regal chords, a sparkle on "futebol"
    m14 = np.zeros((2, N))
    place(m14, pad([m2f(43), m2f(50)], C["guin"] - S_(26), 0.25, r, att=0.4, rel=0.05), S_(26))
    stab(m14, r, C["guin"], [55, 62, 67, 71, 74], 1.0, 0.7, 0.8, cym=0.5, timp=43)
    for k, (dt, ch) in enumerate(((0.9, [55, 60, 64, 67]), (1.5, [57, 62, 66, 69]), (C["fut"] - C["guin"], [55, 59, 62, 67, 71]))):
        for n, pn in zip(ch, np.linspace(-0.3, 0.3, len(ch))):
            place(m14, pan(brass(m2f(n), 0.55 if k < 2 else 0.9, 0.7, r, "horn"), pn), C["guin"] + dt, 0.45)
    for k, n in enumerate((79, 83, 86, 91)):
        place(m14, pan(glock(m2f(n), 0.5, r, dur=1.2), 0.2), C["fut"] + k * 0.06, 0.4)
    m14 = stop(m14, S_(27) - 0.02, 0.08)
    # ---- 26. Scotland: a drone and a fife with a Scotch snap
    m15 = np.zeros((2, N))
    place(m15, pad([m2f(43), m2f(50), m2f(55)], S_(28) - S_(27) - 0.15, 0.45, r, att=0.25, rel=0.1, warm=1800, detune=4), S_(27))
    jig = [(0.0, 79, 0.15), (0.15, 76, 0.3), (0.45, 74, 0.15), (0.6, 71, 0.3), (0.9, 74, 0.3), (1.2, 76, 0.15), (1.35, 79, 0.45),
           (1.8, 81, 0.15), (1.95, 79, 0.3), (2.25, 76, 0.3), (2.55, 74, 0.3), (2.85, 79, 0.45)]
    for dt, n, d in jig:
        tn = S_(27) + 0.12 + dt
        if tn < S_(28) - 0.15:
            place(m15, pan(fife(m2f(n), d * 0.9, 0.6, r), 0.1), tn, 0.55)
    m15 = stop(m15, S_(28) - 0.02, 0.06)
    # ---- 27-29. the federation: stern low brass, hits on the gavel and the stamps; a sad horn for the captain
    m16 = np.zeros((2, N))
    for k, (dt, a_, b_) in enumerate(((0.0, 40, 47), (1.2, 36, 43), (2.4, 38, 45))):
        place(m16, brass(m2f(a_), 1.1, 0.7, r, "tuba"), S_(28) + dt, 0.75)
        place(m16, brass(m2f(b_), 1.1, 0.6, r, "soft"), S_(28) + dt, 0.6)
    place(m16, timpani(m2f(40), 1.0, r, dur=1.4), C["graca"], 0.8)
    for k, (dt, a_, b_) in enumerate(((0.0, 40, 47), (1.4, 36, 43))):
        place(m16, brass(m2f(a_), 1.2, 0.6, r, "tuba"), S_(29) + dt, 0.7)
        place(m16, brass(m2f(b_), 1.2, 0.5, r, "soft"), S_(29) + dt, 0.55)
    for t_ in (C["susp"], C["susp2"]):
        place(m16, timpani(m2f(36), 1.0, r, dur=1.6), t_, 0.85)
        place(m16, brass(m2f(36), 0.6, 0.9, r, "tuba"), t_, 0.7)
    melody = [(0.2, 64, 0.6), (0.8, 67, 0.3), (1.1, 71, 0.9), (2.1, 69, 0.5), (2.6, 67, 1.2)]
    for dt, n, d in melody:
        place(m16, pan(brass(m2f(n), d, 0.55, r, "horn"), -0.1), S_(30) + dt, 0.45)
    place(m16, pad([m2f(40), m2f(47), m2f(55)], S_(31) - S_(30) - 0.3, 0.3, r, att=0.6, rel=0.25), S_(30))
    m16 = stop(m16, S_(31) - 0.02, 0.08)
    # ---- 30. sad: a slow minor groove, the sad trombone on "ruim"
    m17 = np.zeros((2, N))
    place(m17, pad([m2f(40), m2f(47), m2f(52)], C["ruim"] - S_(31), 0.3, r, att=0.5, rel=0.1, warm=600), S_(31))
    for k in range(int((C["ruim"] - S_(31)) / BEAT)):
        place(m17, brass(m2f((40, 47)[k % 2]), BEAT * 0.6, 0.5, r, "tuba"), S_(31) + k * BEAT, 0.6)
    for i, n in enumerate([55, 54, 53, 52]):
        place(m17, pan(brass(m2f(n), 0.26 if i < 3 else 0.75, 0.65, r, "horn", fall=-2 if i == 3 else 0), -0.1), C["ruim"] + i * 0.2, 0.7)
    m17 = stop(m17, S_(32) - 0.02, 0.05)
    # ---- 31. the sneaky theme again; "punido" hits; the wink ting is in the sfx
    m18 = np.zeros((2, N))
    sneaky(m18, r, S_(32), C["pun"] - 0.02, 1.0)
    place(m18, timpani(m2f(36), 1.0, r, dur=1.4), C["pun"], 0.85)
    place(m18, brass(m2f(36), 0.6, 0.9, r, "tuba"), C["pun"], 0.7)
    m18 = stop(m18, S_(33) - 0.02, 0.05)
    # ---- 32. the ending: the groove bursts back, a level-up arpeggio on "nível", a button
    m19 = np.zeros((2, N))
    A32 = S_(33)
    stab(m19, r, A32, [55, 59, 62, 67, 71], 0.95, 0.65, 0.5, cym=0.4)
    groove(m19, r, A32, C["nivel"] + 0.45, A32, lead=True)
    for k, n in enumerate((67, 71, 74, 79, 83, 86, 91)):
        place(m19, pan(glock(m2f(n), 0.55, r, dur=1.0), -0.3 + 0.1 * k), C["nivel"] + k * 0.045, 0.45)
        place(m19, pan(marimba(m2f(n - 12), 0.6, r), 0.1), C["nivel"] + k * 0.045, 0.4)
    stab(m19, r, C["nivel"] + 0.45, [43, 55, 59, 62, 67], 1.0, 0.8, 0.35, cym=0.5, timp=43)
    out = m + m2 + m3 + m4 + m5 + m6 + m7 + m8 + m9 + m10 + m11 + m12 + m13 + m14 + m15 + m16 + m17 + m18 + m19
    out = out + 0.15 * convolve_st(out, make_ir(1.0, 7, pre=0.012, hf=1.3))[:, :N]
    return fades(out, 0.004, 0.25)


# ================================================================================ sfx
def ref_whistle(dur, r):
    """pea whistle: ~3 kHz tone, warbled by the pea (~38 Hz), breathy"""
    n = ns(dur)
    t = np.arange(n) / SR
    wob = np.sin(TAU * 38 * t + 1.3 * np.sin(TAU * 3.1 * t))
    f = 2900 * (1 + 0.022 * wob) * (1 + 0.03 * np.exp(-t / 0.03))
    y = np.sin(phase(f)) * (0.65 + 0.35 * wob) + 0.25 * np.sin(2 * phase(f)) * 0.2
    y += bp(r.standard_normal(n), 2200, 4200, 2) * 0.25
    env = np.clip(t / 0.015, 0, 1) * np.clip((dur - t) / 0.04, 0, 1)
    return fades(y * env, 0.002, 0.02)


def ball_kick(r, big=1.0):
    d = 0.3
    t = tt(d)
    thump = np.sin(phase(95 * (1 + 0.6 * np.exp(-t / 0.01)))) * np.exp(-t / 0.045)
    slap = bp(r.standard_normal(len(t)), 600, 4000, 1) * np.exp(-t / 0.008) * 0.9
    ring = np.sin(phase(np.full(len(t), 420.0))) * np.exp(-t / 0.05) * 0.15
    return fades((thump + slap + ring) * big, 0.0003, 0.03)


def net_swish(r, d=0.55):
    t = tt(d)
    nz = r.standard_normal(len(t))
    sweep = bp(nz, 1500, 7500, 1) * np.sin(np.pi * np.clip(t / (d * 0.8), 0, 1)) ** 1.5
    rattle = bp(nz, 2500, 6000, 2) * (0.5 + 0.5 * np.sin(TAU * 45 * t)) * np.exp(-t / 0.12) * 0.6
    thud = np.sin(phase(np.full(len(t), 150.0))) * np.exp(-t / 0.05) * 0.5
    return fades(sweep + rattle + thud, 0.002, 0.08)


def crowd_bed(dur, r, voices=10):
    n = ns(dur)
    t = np.arange(n) / SR
    roar = bp(colored(n, r, -0.6), 220, 2600, 2)
    roar /= np.std(roar) + 1e-9
    mod = 0.75 + 0.25 * smooth_noise(n, r, 0.6)
    out = st(roar * mod * 0.6)
    for v in range(voices):
        b = G.babble(dur, r, r.uniform(110, 240), r.uniform(0.95, 1.15), rate=r.uniform(3.4, 5.0), active=0.7, fmax=2800)
        b = lp(b, 2400)
        out += pan(b / (np.std(b) + 1e-9) * 0.16, r.uniform(-0.8, 0.8))
    return out


def cheer(dur, r, people=28):
    ap = G.applause(dur, r, people=people)
    ap /= np.max(np.abs(ap)) + 1e-9
    n = ns(dur)
    t = np.arange(n) / SR
    roar = bp(colored(n, r, -0.4), 300, 3500, 2)
    roar = roar / (np.std(roar) + 1e-9) * np.clip(t / 0.15, 0, 1) * np.exp(-t / (dur * 0.5))
    out = 0.6 * ap + st(0.35 * roar)
    for k in range(6):
        h = G.hurrah(r, r.uniform(140, 260), r.uniform(0.95, 1.15), kid=k == 5)
        place(out, pan(h / (np.max(np.abs(h)) + 1e-9) * 0.35, r.uniform(-0.7, 0.7)), r.uniform(0.0, 0.5))
    return out


def groan(r, k=6, d=0.9):
    out = np.zeros((2, ns(d + 0.6)))
    for i in range(k):
        w = G.whoa(r, r.uniform(110, 200), r.uniform(0.6, d))
        place(out, pan(w / (np.max(np.abs(w)) + 1e-9) * 0.4, r.uniform(-0.8, 0.8)), r.uniform(0, 0.12))
    return out


def gasp(r, k=4):
    out = np.zeros((2, ns(0.8)))
    for i in range(k):
        o = G.oof(r, "oh", r.uniform(150, 260))
        place(out, pan(o / (np.max(np.abs(o)) + 1e-9) * 0.45, r.uniform(-0.7, 0.7)), r.uniform(0, 0.06))
    return out


def yawn(r):
    d = 1.0
    n = ns(d)
    t = np.arange(n) / SR
    f0 = 210 * np.interp(t, [0, 0.3, 0.8, d], [1.0, 1.35, 0.9, 0.7])
    forms = G.vowel_track(n, [(0, "a"), (0.5, "a"), (0.8, "o"), (d, "u")])
    amp = np.clip(t / 0.15, 0, 1) * np.clip((d - t) / 0.25, 0, 1)
    return G.vox(f0, forms, amp, r, 1.0, tilt=1.2, breath=0.5)


def tick(r):
    return modal(0.03, [(3200, 1.0, 0.004), (5100, 0.5, 0.003)], r)


def ting(r, notes, vel=0.5, gap=0.07):
    y = np.zeros(ns(2.0))
    for k, n in enumerate(notes):
        g = glock(m2f(n), vel, r, dur=1.6)
        i = ns(k * gap)
        y[i: i + len(g)] += g[: len(y) - i]
    return y


def pop(r, f=900):
    d = 0.12
    t = tt(d)
    return fades(np.sin(phase(f * (1 + 1.5 * np.exp(-t / 0.01)))) * np.exp(-t / 0.03) + hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.003) * 0.4, 0.0003, 0.02)


def poof(r):
    d = 0.7
    t = tt(d)
    nz = lp(r.standard_normal(len(t)), 1800) * np.clip(t / 0.01, 0, 1) * np.exp(-t / 0.18)
    low = np.sin(phase(140 * np.exp(-t / 0.15) + 50)) * np.exp(-t / 0.12) * 0.7
    return fades(nz + low, 0.001, 0.1)


def stamp_thunk(r):
    d = 0.5
    t = tt(d)
    body = modal(d, [(95, 1.0, 0.09), (190, 0.6, 0.05), (420, 0.35, 0.03), (900, 0.2, 0.015)], r)
    click = hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.003) * 0.8
    paper = bp(r.standard_normal(len(t)), 1500, 6000, 1) * np.exp(-t / 0.04) * 0.5
    return fades(body + click + paper, 0.0003, 0.08)


def paper_rip(r, d=0.3):
    t = tt(d)
    crackle = (r.uniform(size=len(t)) < 0.06).astype(float) * r.standard_normal(len(t))
    y = bp(r.standard_normal(len(t)) * 0.5 + crackle * 3, 900, 7000, 1) * np.sin(np.pi * t / d) ** 0.7
    return fades(y, 0.003, 0.03)


def page_flip(r):
    d = 0.35
    t = tt(d)
    return fades(bp(r.standard_normal(len(t)), 1200, 7000, 1) * np.sin(np.pi * t / d) ** 2 * (0.6 + 0.4 * np.sin(TAU * 18 * t)), 0.005, 0.05)


def scribble(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    strokes = 0.5 + 0.5 * np.sin(TAU * 7.5 * t + 2 * np.sin(TAU * 1.3 * t))
    return bp(colored(n, r, 0.2), 1800, 7000, 2) * strokes ** 2 * 0.8


def glass(r):
    d = 1.4
    t = tt(d)
    crack = hp(r.standard_normal(len(t)), 1200) * np.exp(-t / 0.01) * 1.2
    y = crack.copy()
    for k in range(26):
        t0 = r.uniform(0.0, 0.5) ** 1.6
        f = r.uniform(2800, 9500)
        i0 = ns(t0)
        L = len(t) - i0
        tl = np.arange(L) / SR
        y[i0:] += np.sin(TAU * f * tl + r.uniform(0, TAU)) * np.exp(-tl / r.uniform(0.03, 0.12)) * r.uniform(0.15, 0.45) * np.exp(-t0 * 2)
    return fades(y, 0.0003, 0.1)


def gavel(r):
    return modal(0.25, [(420, 1.0, 0.03), (980, 0.6, 0.02), (1900, 0.3, 0.01)], r) + hp(r.standard_normal(ns(0.25)), 2000) * np.exp(-tt(0.25) / 0.002) * 0.5


def gulp(r):
    d = 0.22
    t = tt(d)
    return fades(np.sin(phase(180 + 420 * (t / d) ** 2)) * np.sin(np.pi * t / d) ** 1.5 * 0.8 + lp(r.standard_normal(len(t)), 600) * np.exp(-t / 0.02) * 0.3, 0.002, 0.03)


def slide_whistle(dur, f0, f1, r):
    t = tt(dur)
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.012 * np.sin(TAU * 6 * t))
    y = np.sin(phase(f)) + 0.08 * lp(r.standard_normal(len(t)), 3000)
    return fades(y * np.minimum(1, t / 0.03), 0.01, 0.06)


def popper(r):
    d = 0.9
    t = tt(d)
    p_ = (hp(r.standard_normal(len(t)), 800) * np.exp(-t / 0.006) + np.sin(phase(300 * np.exp(-t / 0.02) + 120)) * np.exp(-t / 0.03))
    rustle = bp(r.standard_normal(len(t)), 2500, 9000, 1) * np.exp(-t / 0.35) * 0.35 * (t > 0.03)
    return fades(p_ + rustle, 0.0003, 0.1)


def time_stop(r):
    """time freezes: a falling 'vwoomp', a breathy hiss cut short, a glassy shimmer"""
    d = 0.9
    t = tt(d)
    sweep = np.sin(phase(70 + 830 * np.exp(-t / 0.09))) * np.exp(-t / 0.22)
    hiss = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.05) * 0.5
    y = sweep + hiss + ting(r, [100, 103, 107], 0.35, 0.03)[: len(t)] * 0.5
    return fades(y, 0.001, 0.1)


def time_go(r):
    """time restarts: a rising swell into the ball"""
    d = 0.32
    t = tt(d)
    f = 120 * (900 / 120) ** (t / d)
    y = np.sin(phase(f)) * (t / d) ** 2 * 0.6 + bp(r.standard_normal(len(t)), 900, 7000, 1) * (t / d) ** 3 * 0.7
    return fades(y, 0.01, 0.01)


def impact(r):
    """the ball hits the lens: a deep thump, a slap and a short ring"""
    d = 0.9
    t = tt(d)
    boom = np.sin(phase(42 + 90 * np.exp(-t / 0.05))) * np.exp(-t / 0.25)
    slap = bp(r.standard_normal(len(t)), 500, 6000, 1) * np.exp(-t / 0.012) * 1.1
    ring = np.sin(phase(np.full(len(t), 610.0))) * np.exp(-t / 0.12) * 0.12
    return fades(boom + slap + ring, 0.0003, 0.1)


def build_sfx():
    r = rng(2002)
    s = np.zeros((2, N))
    wh = lambda t, g=0.3, d=0.6, lo=350, hi=2600: place(s, G.whoosh(d, r, peak=d / 2, f_lo=lo, f_hi=hi, tail=0.2), t - d / 2, g)
    # ---- the stadium crowd bed, cut with the picture (sparse in the dead last round, silent in the rooms)
    bed = crowd_bed(DUR, r, voices=10)
    env = np.zeros(N)
    for k in range(len(SETS)):
        a, b = ns(CUTS[k]), ns(CUTS[k + 1])
        lvl = 0.0 if SETS[k] != "estadio" else (0.35 if NAMES[k] == "last" else 1.0)
        if NAMES[k] == "freeze":
            a = ns(C["hit"])   # the crowd is frozen too, until the ball hits the lens
        env[a:b] = lvl
    sm = ns(0.015)
    env = np.convolve(env, np.ones(sm) / sm, mode="same")
    place(s, bed * env[None, :], 0.0, 0.12)
    # room tone for the interiors and the desk: nothing (keeps the cut clean); a whoosh into each new place
    for k in range(1, len(SETS)):
        if SETS[k] != SETS[k - 1]:
            wh(CUTS[k], 0.2)
    # ---- A. time stops (a falling "vwoomp" + shimmer), the captain whooshes in, a frozen clock ticks; time restarts
    place(s, time_stop(r), 0.0, 0.3)
    wh(0.12, 0.25, 0.35, 700, 3500)
    t, i = 0.35, 0
    while t < C["rel"] - 0.1:
        place(s, pan(tick(r) * (1.0 if i % 2 else 0.7), 0.3 if i % 2 else -0.3), t, 0.22)
        t += 0.5
        i += 1
    place(s, time_go(r), C["rel"] - 0.05, 0.45)
    wh(C["hit"] - 0.08, 0.35, 0.3, 600, 4000)
    place(s, impact(r), C["hit"], 0.7)
    place(s, cheer(2.0, r, 30), C["hit"] + 0.06, 0.32)
    # ---- C1-C3. the own goals: net swishes, the kick, the crowd groans
    place(s, net_swish(r), C["hitC1"], 0.5)
    place(s, groan(r, 5, 0.6), C["hitC1"] + 0.06, 0.28)
    place(s, net_swish(r, 0.45), C["hitC2"], 0.5)
    place(s, ball_kick(r, 1.0), C["kickC3"], 0.5)
    place(s, net_swish(r), C["hitC3"], 0.5)
    place(s, groan(r, 7, 0.9), C["hitC3"] + 0.05, 0.38)
    # ---- D. the counter ticks up to 149, the roar
    t, t0_, t1_ = C["t149h"], C["t149h"], C["land149"]
    while t < t1_:
        place(s, pan(tick(r), 0.0), t, 0.25)
        t += 0.09 - 0.06 * (t - t0_) / (t1_ - t0_)
    place(s, cheer(2.0, r, 30), t1_, 0.34)
    # ---- E. the wink
    place(s, ting(r, [98, 103], 0.55, 0.08), C["prop1"], 0.35)
    # ---- 3. "absurda": the fans gasp, popcorn
    place(s, gasp(r, 4), C["absurda"] - 0.02, 0.32)
    for k in range(9):
        place(s, pan(pop(r, r.uniform(700, 1300)), r.uniform(-0.4, 0.4)), C["absurda"] + 0.05 + r.uniform(0, 0.55), 0.18)
    # ---- 4. the map: the pin drops with a pop; ÁFRICA pops in
    place(s, pop(r, 700), C["mada"], 0.4)
    place(s, pop(r, 1000), C["africa"], 0.28)
    place(s, stamp_thunk(r) * 0.6, C["y2002"], 0.4)
    # ---- 5-7. the previous round: two touches; the whistle; the clock ticks over; the poof
    place(s, pan(ball_kick(r, 0.5), -0.2), S_(5) + 0.4, 0.35)
    place(s, pan(ball_kick(r, 0.45), 0.2), S_(5) + 1.3, 0.3)
    place(s, ref_whistle(0.55, r), C["pen"] - 0.02, 0.42)
    place(s, groan(r, 5, 0.8), C["pen"] + 0.25, 0.3)
    place(s, tick(r), C["fimJ"], 0.4)
    place(s, poof(r), C["titulo"], 0.6)
    place(s, ting(r, [96, 91], 0.4, 0.06), C["titulo"] + 0.05, 0.25)
    # ---- 8. the champions: confetti pop + cheer
    place(s, popper(r), C["campeao"] - 0.02, 0.45)
    place(s, cheer(1.8, r, 30), S_(8), 0.32)
    # ---- 9. the deflate and the yawn
    place(s, pan(slide_whistle(0.9, 1300, 350, r), 0.0), S_(9) + 0.05, 0.12)
    place(s, yawn(r), C["nada"] - 0.05, 0.3)
    # ---- 10. the sheet rips off, the marker draws the arrows
    place(s, paper_rip(r, 0.28), C["plano"] - 0.03, 0.45)
    place(s, pan(scribble(0.68, r), 0.1), C["plano"] + 0.1, 0.25)
    # ---- 11. the referee gulps; 12. the wink
    place(s, gulp(r), C["arb"] + 0.05, 0.4)
    place(s, ting(r, [98, 103], 0.55, 0.08), C["estr"], 0.35)
    # ---- 13. kick-off: whistle, the tap, the murmur during the pause
    place(s, ref_whistle(0.6, r), C["apitou"] - 0.02, 0.45)
    place(s, ball_kick(r, 0.45), C["bola"] - 0.2, 0.4)
    # ---- 14. the big kick, the flight, the own goal: net, groan + laughs
    place(s, ball_kick(r, 1.2), C["chut"], 0.6)
    wh(C["chut"] + 0.35, 0.3, 0.7, 500, 3000)
    place(s, net_swish(r), C["gol1"], 0.5)
    place(s, groan(r, 7, 1.0), C["gol1"] + 0.08, 0.4)
    # ---- 15-17. de novo x3
    place(s, ball_kick(r, 0.8), C["n1"] - 0.55, 0.3)
    place(s, net_swish(r, 0.5), C["n1"], 0.5)
    place(s, groan(r, 5, 0.7), C["n2"] - 0.05, 0.3)
    place(s, net_swish(r, 0.45), C["n3"], 0.35)
    # ---- 18. the stopwatch ticking fast
    t = S_(19)
    while t < S_(20) - 0.05:
        place(s, pan(tick(r), 0.15), t, 0.2)
        t += 0.115
    # ---- 19. balls whooshing past every 0.9 s
    t = S_(20) + 0.25
    while t < S_(21) - 0.2:
        wh(t + 0.35, 0.18, 0.55, 600, 3200)
        t += 0.9
    # ---- 20. question marks pop
    for k in range(3):
        place(s, pan(pop(r, 1100 + 200 * k), -0.3 + 0.3 * k), C["ent"] + 0.12 * k, 0.32)
    t = S_(21) + 0.3
    while t < S_(22) - 0.2:
        wh(t + 0.3, 0.12, 0.5, 600, 3200)
        t += 1.1
    # ---- 21. the final whistle (three blasts), counter ticks, the roar on 149
    for dt, d in ((0.0, 0.22), (0.32, 0.22), (0.64, 0.85)):
        place(s, ref_whistle(d, r), C["fim"] + dt, 0.42)
    t = C["fim"] + 0.3
    while t < C["t149"]:
        place(s, tick(r), t, 0.22)
        k = (t - C["fim"]) / (C["t149"] - C["fim"])
        t += 0.12 - 0.08 * k
    place(s, cheer(2.4, r, 30), C["t149"], 0.33)
    # ---- 22. the newspaper spins in and slaps the desk
    wh(S_(23) + 0.3, 0.3, 0.8, 300, 2200)
    place(s, stamp_thunk(r) * 0.5 + 0, C["hist"], 0.45)
    place(s, page_flip(r), C["hist"] + 0.02, 0.4)
    # ---- 23. the ball flies in, the glass cracks
    wh(C["queb"] - 0.15, 0.25, 0.45, 600, 3000)
    place(s, glass(r), C["queb"], 0.55)
    # ---- 24. the year stamps on; 25. the book opens, a sparkle; 26. chalk, a pop for ESCÓCIA
    place(s, stamp_thunk(r), C["y1885"], 0.5)
    place(s, page_flip(r), C["guin"] - 0.05, 0.45)
    place(s, ting(r, [91, 95, 98, 103], 0.45, 0.06), C["fut"], 0.3)
    place(s, pan(scribble(0.4, r), 0.1), C["n36"] - 0.05, 0.35)
    place(s, pop(r, 900), C["esc"], 0.3)
    # ---- 27-31. gavel, stamps
    place(s, gavel(r), C["graca"], 0.5)
    place(s, gavel(r), C["graca"] + 0.16, 0.35)
    for t_ in (C["susp"], C["susp2"], C["pun"]):
        place(s, stamp_thunk(r), t_, 0.6)
    place(s, ting(r, [98, 103], 0.5, 0.08), C["prop"], 0.3)
    # ---- 32. the cheer at the end and the sparkle on "nível"
    place(s, cheer(1.7, r, 26), S_(33) + 0.05, 0.3)
    place(s, ting(r, [103, 107], 0.55, 0.06), C["nivel"], 0.32)
    return fades(s, 0.002, 0.2)


if __name__ == "__main__":
    import sys
    if "sfx" not in sys.argv[1:]:
        mus = build_music()
        write_wav(W("music.wav"), norm(mus) * 0.9)
        print("music done")
    sfx = build_sfx()
    write_wav(W("sfx.wav"), norm(sfx) * 0.9)
    print(f"stems: {N} samples = {DUR:.3f} s")
