"""Instrument and SFX helpers carried over from the "149 a 0" build (unchanged)."""
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, place, reson)
from instruments import m2f, brass, glock, vibes, musicbox, triangle, snare, snare_roll, cymbal, timpani, brush, pluck, pad, fife
import sfx_gen as G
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


