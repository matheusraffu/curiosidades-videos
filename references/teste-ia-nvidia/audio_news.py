#!/usr/bin/env python3
"""Stems for the "IA em 1 minuto" news short (levels are set later by mix.py, which keeps them under the voice):
  work/music.wav  a tense 120 BPM news bed in A minor (sub bass, kick, hats, a plucked 16th arpeggio), darker and
                  sparser for the scandal, a riser into "a virada", a bright C-major four-on-the-floor for the comeback and
                  the +31 %, a half-time serious bed for national security / the investigation, a soft button on the question.
  work/sfx.wav    whooshes on the cuts, the counter roll, impacts and stamps, glitches, the bomb, the ring cracking, paper,
                  calendar flips, the door slam, bubbles, the gavel, the scale creaking, the comment pop.
Cue times come from the picture (work/timeline.json, written by news/main.js from news/story.js)."""
import json
import os
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, colored, fades, phase, modal, pan, st, place, read_wav, write_wav
from instruments import m2f, pluck, pad, cymbal, snare, snare_roll, timpani, glock
import sfx_gen as G
from lib149 import kick, clap, shaker, rim, tick, ting, pop, stamp_thunk, paper_rip, page_flip, scribble, glass, gavel, slide_whistle, impact, cheer

pn = lambda x, p=0.0: pan(x if np.ndim(x) == 1 else np.asarray(x).mean(0), p)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda *p: os.path.join(ROOT, "work", *p)
voice, sr = read_wav(W("voice.wav"))
assert sr == SR
N = voice.shape[1]
DUR = N / SR
TL = json.load(open(W("timeline.json")))
C = TL["cues"]
CUT = dict(zip(C["sets"], C["cuts"]))
norm = lambda x: x / (np.max(np.abs(x)) + 1e-12)

BPM = 120.0
BEAT = 60.0 / BPM
S16 = BEAT / 4


def sub(f, d, vel=0.8):
    t = tt(d)
    y = np.sin(phase(np.full(len(t), f))) + 0.25 * np.sin(phase(np.full(len(t), 2 * f)))
    env = np.minimum(1, t / 0.01) * np.exp(-t / (d * 0.9))
    return fades(y * env * vel, 0.002, 0.03)


def hat(vel, r, open_=False):
    d = 0.35 if open_ else 0.06
    t = tt(d)
    return hp(r.standard_normal(len(t)), 7000) * np.exp(-t / (0.09 if open_ else 0.014)) * vel


def riser(d, r, f0=300, f1=5000):
    t = tt(d)
    nz = colored(len(t), r, 0.3)
    u = t / d
    y = np.zeros(len(t))
    # sweep a band-pass up by processing in chunks
    for k in range(24):
        a, b = int(k * len(t) / 24), int((k + 1) * len(t) / 24)
        fc = f0 * (f1 / f0) ** (k / 23)
        y[a:b] = bp(nz, fc * 0.7, min(fc * 1.4, 20000), 2)[a:b]
    tone = np.sin(phase(220 * 2 ** (2 * u))) * 0.25
    return fades((y + tone) * u ** 2.2, 0.01, 0.02)


def boom(r, d=1.6, f=38):
    t = tt(d)
    y = np.sin(phase(f + 70 * np.exp(-t / 0.06))) * np.exp(-t / 0.45)
    y += lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.25) * 0.8
    y += bp(r.standard_normal(len(t)), 800, 5000, 1) * np.exp(-t / 0.03) * 0.6
    return fades(y, 0.0005, 0.2)


def glitch(r, d=0.22):
    n = ns(d)
    y = np.zeros(n)
    i = 0
    while i < n:
        L = int(r.uniform(0.008, 0.03) * SR)
        kind = r.integers(0, 3)
        seg = r.standard_normal(L) if kind == 0 else np.sign(np.sin(TAU * r.uniform(200, 1800) * np.arange(L) / SR)) if kind == 1 else np.zeros(L)
        y[i:i + L] = seg[: max(0, min(L, n - i))] * r.uniform(0.3, 0.9)
        i += L
    y = np.round(y * 6) / 6  # crush
    return fades(bp(y, 300, 9000, 1), 0.001, 0.01)


def blip(f0, f1, d=0.12, vel=0.6):
    t = tt(d)
    return fades(np.sin(phase(f0 * (f1 / f0) ** (t / d))) * np.exp(-t / (d * 0.5)) * vel, 0.001, 0.01)


def beep(f=1250, d=0.16, vel=0.5):
    t = tt(d)
    return fades((np.sign(np.sin(TAU * f * t)) * 0.35 + np.sin(TAU * f * t)) * vel, 0.003, 0.02)


def whoosh(r, d=0.4, peak=0.18):
    return G.whoosh(d, r, peak=peak, f_lo=400, f_hi=3200, width=0.8, tail=0.15, air=0.2)


def creak(r, d=0.6, a=1.0):
    return G.creak(d, r, 60 * a, 140 * a, G.WOOD, [(0, 0.2), (0.4, 1), (1, 0.3)], rough=0.15, noise=0.05)


# ================================================================================ music
CH = {"Am": [57, 60, 64], "F": [53, 57, 60], "C": [55, 60, 64], "G": [55, 59, 62], "Dm": [57, 62, 65], "E": [56, 59, 64]}
ROOTS = {"Am": 33, "F": 29, "C": 36, "G": 31, "Dm": 38, "E": 28}


def groove(m, r, t0, t1, prog, kick_pat="13", hats=True, arp=True, bass=True, clap24=False, gain=1.0, arp_oct=12, bright=0.45):
    bar = 4 * BEAT
    nb = int(np.ceil((t1 - t0) / bar))
    for b in range(nb):
        ch = prog[b % len(prog)]
        tb = t0 + b * bar
        for beat in range(4):
            tq = tb + beat * BEAT
            if tq >= t1: break
            if str(beat + 1) in kick_pat: place(m, pn(kick(0.95, r), 0), tq, 0.9 * gain)
            if clap24 and beat in (1, 3): place(m, pn(clap(0.6, r), 0.05), tq, 0.55 * gain)
            if hats:
                for k in range(2):
                    th = tq + k * BEAT / 2
                    if th < t1: place(m, pn(hat(0.5 if k else 0.3, r), 0.3), th, 0.35 * gain)
            if bass:
                for k in range(2):
                    tb2 = tq + k * BEAT / 2
                    if tb2 < t1: place(m, pn(sub(m2f(ROOTS[ch]), BEAT / 2 * 0.9, 0.9), 0), tb2, 0.75 * gain)
        if arp:
            notes = CH[ch]
            seq = [notes[0], notes[1], notes[2], notes[1] + 12 - 12, notes[2], notes[0] + 12, notes[2], notes[1]]
            for k in range(16):
                ta = tb + k * S16
                if ta >= t1: break
                n = seq[k % len(seq)] + arp_oct - 12
                place(m, pn(pluck(m2f(n), 0.5, rng(k + b * 31), dur=0.35, bright=bright), 0.25 if k % 2 else -0.25), ta, 0.32 * gain)


def chords(m, r, t0, t1, prog, vel=0.35, warm=900, bars=1):
    bar = 4 * BEAT * bars
    k = 0
    t = t0
    while t < t1:
        d = min(bar, t1 - t)
        place(m, pad([m2f(n) for n in CH[prog[k % len(prog)]]], d, vel, rng(100 + k), att=0.25, rel=0.4, warm=warm), t, 1.0)
        t += bar
        k += 1


def build_music():
    r = rng(2026)
    m = np.zeros((2, N + SR))
    t_hit = C["trilhao"]
    # ---- hook: a low drone, heartbeat kicks, a riser into the trillion, the drop
    chords(m, r, 0.0, t_hit, ["Am"], vel=0.3, warm=500)
    for tq in (0.0, 0.5, 1.17, 1.67): place(m, pn(kick(0.8, r), 0), tq, 0.7)
    place(m, riser(t_hit - 0.9, r), 0.9, 0.55)
    place(m, pn(boom(r), 0), t_hit, 0.9); place(m, cymbal(0.8, r, 2.0), t_hit, 0.5)
    groove(m, r, t_hit + 0.05, CUT["espionagem"], ["Am", "F"], kick_pat="13", arp=True, gain=0.8)
    # ---- espionage: the glitch cuts the band, then the main groove in A minor until the bomb
    t = CUT["espionagem"] + 0.25
    groove(m, r, t, CUT["bomba"], ["Am", "F", "C", "G"], kick_pat="13", arp=True)
    chords(m, r, t, CUT["bomba"], ["Am", "F", "C", "G"], vel=0.22, warm=800)
    # ---- the bomb: silence on the alert, the hit, then the dark scandal bed (no arpeggio)
    place(m, pn(boom(r, 2.0, 34), 0), C["bomba"], 1.0); place(m, cymbal(0.9, r, 2.4, 0.8), C["bomba"], 0.5)
    t = C["bomba"] + 0.4
    groove(m, r, t, C["naovolta"] - 0.05, ["Dm", "Am", "E", "Am"], kick_pat="1", arp=False, hats=True, gain=0.85)
    chords(m, r, t, C["naovolta"], ["Dm", "Am", "E", "Am"], vel=0.3, warm=600)
    # ---- NÃO VOLTA: the band stops on the slam; a riser into the twist
    place(m, riser(C["virada"] - CUT["virada"] + 0.1, r, 200, 7000), CUT["virada"] - 0.1, 0.6)
    for tv, v in snare_roll(C["virada"] - 0.9, C["virada"], 0.2, 0.8, r, rate=22): place(m, pn(snare(v, r, 0.2), 0.1), tv, 0.4)
    place(m, pn(boom(r, 1.4, 45), 0), C["virada"], 0.9); place(m, cymbal(0.9, r, 2.4), C["virada"], 0.55)
    # ---- the comeback: bright C major, four on the floor, claps, until "por quê"
    t = C["virada"] + 0.02
    groove(m, r, t, CUT["porque"], ["C", "G", "Am", "F"], kick_pat="1234", clap24=True, arp=True, bright=0.7, arp_oct=24)
    chords(m, r, t, CUT["porque"], ["C", "G", "Am", "F"], vel=0.25, warm=1200)
    place(m, riser(C["alta31"] - CUT["alta"], r, 400, 8000), CUT["alta"], 0.5)
    place(m, pn(boom(r, 1.2, 50), 0), C["alta31"], 0.8); place(m, cymbal(1.0, r, 2.6, 1.2), C["alta31"], 0.6)
    # ---- por quê: a hit and a half-time serious bed
    place(m, pn(boom(r, 1.6, 36), 0), CUT["porque"] + 0.08, 0.9)
    t = CUT["corrida"]
    groove(m, r, t, CUT["final"], ["Am", "F", "Dm", "E"], kick_pat="1", arp=True, bright=0.3, gain=0.75, arp_oct=12)
    chords(m, r, t, CUT["final"], ["Am", "F", "Dm", "E"], vel=0.3, warm=700)
    # ---- the question: a soft pad, ticking hats; the button on "comenta aí"
    chords(m, r, CUT["final"], DUR, ["F", "C"], vel=0.26, warm=800)
    tq = CUT["final"]
    while tq < C["comenta"]: place(m, pn(hat(0.35, r), 0.2), tq, 0.3); tq += BEAT / 2
    end = C["comenta"] + 0.1
    for i, n in enumerate((72, 76, 79, 84)): place(m, pn(glock(m2f(n), 0.5, rng(n), 1.2), 0.2), end + i * 0.06, 0.5)
    place(m, pn(sub(m2f(36), 0.8, 1.0), 0), end, 0.8)
    return fades(m[:, :N], 0.004, 0.3)


# ================================================================================ SFX
def build_sfx():
    r = rng(28)
    s = np.zeros((2, N + SR))
    P = lambda x, t, g=1.0, p=0.0: place(s, pn(x, p), t, g)
    hard = {"espionagem", "despencou", "bomba", "porque", "virada", "alta"}
    for k in range(1, len(C["cuts"])):
        if C["sets"][k] not in hard: P(whoosh(r), C["cuts"][k] - 0.16, 0.45, (k % 2) * 0.5 - 0.25)
    # hook: the counter roll, the avatar pop, the trillion
    tq, dt = 0.02, 0.09
    while tq < C["trilhao"] - 0.05: P(tick(r), tq, 0.35, 0.2); tq += dt; dt = max(0.035, dt * 0.93)
    P(pop(r, 1300), C["volta"] + 0.1, 0.5)
    P(impact(r), C["trilhao"], 0.8); P(ting(r, [84, 88, 91, 96], 0.6, 0.04), C["trilhao"] + 0.05, 0.5)
    P(pop(r, 1100), C["trilhao"] + 0.25, 0.4)
    # espionage: glitch, the spy, the stamp
    P(glitch(r), CUT["espionagem"] - 0.03, 0.6); P(blip(900, 140, 0.4, 0.8), CUT["espionagem"], 0.35)
    P(pop(r, 700), C["spy"], 0.5); P(stamp_thunk(r), C["espionagem"], 0.9); P(impact(r), C["espionagem"], 0.45)
    # who he is: name slams, the 33 counter
    P(pop(r, 1000), CUT["nome"] + 0.05, 0.4)
    for i in range(0, 33, 2): P(tick(r), C["anos"] + 0.75 * (1 - (1 - i / 33) ** (1 / 3)), 0.35)
    P(ting(r, [88], 0.4), C["anos"] + 0.75, 0.35)
    # chip: power-up
    P(blip(300, 1200, 0.18, 0.7), C["chips"], 0.45)
    P(riser(0.7, r, 800, 9000), C["ia"] - 0.3, 0.3); P(ting(r, [81, 88, 93], 0.45, 0.05), C["ia"], 0.4)
    # chat: bubbles, typing, the chip, data blips
    P(pop(r, 1500), CUT["chatgpt"] + 0.27, 0.5); P(pop(r, 1200), C["voce"] - 0.08, 0.45)
    for i in range(6): P(rim(0.25, r), CUT["chatgpt"] + 0.75 + i * 0.13, 0.3, 0.3)
    P(pop(r, 1000), C["treinado"] - 0.1, 0.5); P(pop(r, 800), C["treinado"] - 0.25, 0.45)
    for i in range(6): P(blip(1500, 2600, 0.06, 0.4), C["treinado"] + 0.4 + i * 0.18, 0.3, -0.3)
    # the bomb: alert beeps, the boom, debris
    P(beep(1250), CUT["bomba"] + 0.05, 0.35); P(beep(1250), CUT["bomba"] + 0.45, 0.35)
    P(boom(r, 2.0, 30), C["bomba"], 0.9); P(paper_rip(r, 0.3), C["bomba"] + 0.02, 0.5)
    # the affair: slam, the ring cracks, the gem falls
    P(impact(r), C["caso"], 0.4); P(glass(r), C["casamento"], 0.55); P(ting(r, [96], 0.3), C["casamento"] + 0.5, 0.3)
    # the spy file: slide, redaction scribbles, stamps
    P(paper_rip(r, 0.25), CUT["espia"] + 0.05, 0.35)
    P(scribble(1.0, r), CUT["espia"] + 0.35, 0.3)
    P(stamp_thunk(r), C["espia"], 0.9); P(stamp_thunk(r), C["nega"], 0.85); P(impact(r), C["nega"], 0.35)
    # resignation: calendar flips, the stamp
    for i in range(4): P(page_flip(r), C["flip1"] + 0.05 + i * 0.21, 0.45)
    P(stamp_thunk(r), C["renunciou"], 0.9); P(impact(r), C["renunciou"], 0.45)
    # the plunge
    P(glitch(r, 0.18), CUT["despencou"] - 0.02, 0.55); P(slide_whistle(0.55, 1500, 350, r), C["despencou"] - 0.35, 0.3); P(boom(r, 1.0, 40), C["despencou"], 0.6)
    # NOT coming back: creak, slam
    P(creak(r, 0.25, 1.4), C["naovolta"] - 0.24, 0.5); P(boom(r, 1.0, 55), C["naovolta"], 0.9); P(stamp_thunk(r), C["naovolta"] + 0.03, 0.7)
    # the twist: spin whoosh
    P(whoosh(r, 0.5, 0.3), C["virada"] - 0.35, 0.6)
    # government: bubbles
    for i in range(3): P(pop(r, [900, 1300, 1000][i]), C["conversa"] - 0.15 + i * 0.28, 0.5, (-0.3, 0.3, -0.3)[i])
    # back: rapid calendar flips, the stamp, a small cheer
    for i in range(8): P(page_flip(r), C["flip2"] + i * 0.07, 0.3)
    P(stamp_thunk(r), C["voltou"], 0.9); P(cheer(1.4, r, people=18), C["voltou"] + 0.05, 0.35); P(pop(r, 1200), C["voltou"] + 0.3, 0.4)
    # eleven days: ticks, the bar
    for i in range(11): P(tick(r), CUT["onzedias"] + 0.05 + 0.6 * (1 - (1 - i / 11) ** (1 / 3)), 0.4)
    P(whoosh(r, 0.9, 0.5), C["onze"], 0.3)
    # +31 %: the hit, the cash, the crowd, the card
    P(impact(r), C["alta31"], 0.6); P(ting(r, [84, 88, 91, 96, 100], 0.6, 0.04), C["alta31"] + 0.05, 0.5); P(cheer(2.0, r, people=26), C["alta31"] + 0.1, 0.45)
    P(whoosh(r, 0.45, 0.25), C["maior"] - 0.2, 0.5)
    # por quê
    P(blip(200, 90, 0.4, 0.8), CUT["porque"] + 0.05, 0.4)
    # race: pass-bys, the IA tag
    for i in range(3): P(whoosh(r, 0.35, 0.12), CUT["corrida"] + 0.2 + i * 0.5, 0.3, (-0.5, 0.5, 0)[i])
    P(pop(r, 1400), C["corrida"] + 0.62, 0.4)
    # security: the shield, the lock
    P(modal(1.2, [(320, 1.0, 0.25), (810, 0.6, 0.18), (1460, 0.4, 0.12), (2380, 0.25, 0.08)], r), CUT["seguranca"] + 0.05, 0.4)
    P(rim(0.9, r), C["seguranca"] - 0.05, 0.55); P(tick(r), C["seguranca"], 0.5)
    # investigation: paper, the lens glint, the tape
    P(paper_rip(r, 0.2), CUT["investigacao"] + 0.05, 0.3); P(ting(r, [93], 0.35), CUT["investigacao"] + 0.9, 0.3); P(whoosh(r, 0.5, 0.25), C["investigacao"] - 0.3, 0.5)
    # Congress: marker circles, the dome, the mic, the gavel
    P(scribble(0.35, r), C["congresso"] - 1.25, 0.3); P(scribble(0.35, r), C["congresso"] - 0.95, 0.3)
    P(pop(r, 900), C["depor"] - 0.05, 0.45); P(gavel(r), C["congresso"], 0.8); P(gavel(r), C["congresso"] + 0.18, 0.6)
    # the question: the scale creaks, tips; the comment pop
    P(creak(r, 0.5), C["trilhoes"], 0.4); P(creak(r, 0.7, 0.8), C["uma"], 0.55); P(impact(r), C["uma"] + 0.12, 0.3)
    P(pop(r, 1100), C["comenta"], 0.6); P(pop(r, 1600), C["comenta"] + 0.08, 0.4)
    return fades(s[:, :N], 0.002, 0.2)


if __name__ == "__main__":
    mus = build_music()
    write_wav(W("music.wav"), norm(mus) * 0.9)
    sfx = build_sfx()
    write_wav(W("sfx.wav"), norm(sfx) * 0.9)
    print(f"stems: {N} samples = {DUR:.3f} s")
