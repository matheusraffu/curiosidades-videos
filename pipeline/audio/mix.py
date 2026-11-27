#!/usr/bin/env python3
"""mix.py: gated-RMS level lock. Music and SFX sit at 50 % of the voice (-6.0 dB, gated RMS); SFX peaks are capped at
0.7 x the voice peak. No ducking, no compression, no EQ: the voice is untouched and each stem gets one constant gain.

  python3 mix.py voice.wav music.wav sfx.wav [--out mix.wav]

Gated RMS: mean power of 400 ms blocks (100 ms hop, mid channel) that pass an absolute gate (-70 dBFS) and a relative
gate (10 dB below the mean power of the blocks that passed the absolute gate), as in BS.1770 but unweighted.
Writes a 32-bit float WAV (it may exceed 0 dBFS; finish.sh applies the one master gain and the peak limiter).
"""
import argparse
import numpy as np
from scipy.io import wavfile
from dsp import SR, read_wav, st

ap = argparse.ArgumentParser()
ap.add_argument("voice")
ap.add_argument("music")
ap.add_argument("sfx")
ap.add_argument("--out", default="mix.wav")
ap.add_argument("--ratio", type=float, default=0.5, help="music / sfx gated RMS relative to the voice (0.5 = -6 dB)")
ap.add_argument("--sfx-peak", type=float, default=0.7, help="sfx peak cap relative to the voice peak")
a = ap.parse_args()


def load(p, n=None):
    x, sr = read_wav(p)
    assert sr == SR, (p, sr)
    x = st(x)
    if n is not None:
        x = np.pad(x, ((0, 0), (0, max(0, n - x.shape[1]))))[:, :n]
    return x


def gated_rms(x, win=0.4, hop=0.1):
    m = x.mean(0)
    w, h = int(win * SR), int(hop * SR)
    if len(m) < w:
        return float(np.sqrt(np.mean(m ** 2)))
    P = np.array([np.mean(m[i:i + w] ** 2) for i in range(0, len(m) - w + 1, h)])
    P = P[P > 10 ** (-70 / 10)]
    if not len(P):
        return 0.0
    P = P[P > np.mean(P) * 10 ** (-10 / 10)]
    return float(np.sqrt(np.mean(P)))


db = lambda v: 20 * np.log10(max(v, 1e-12))
voice = load(a.voice)
n = voice.shape[1]
music, sfx = load(a.music, n), load(a.sfx, n)

V, Vpk = gated_rms(voice), float(np.max(np.abs(voice)))
M, S, Spk = gated_rms(music), gated_rms(sfx), float(np.max(np.abs(sfx)))
gm = a.ratio * V / M
gs_level, gs_peak = a.ratio * V / S, a.sfx_peak * Vpk / Spk
gs = min(gs_level, gs_peak)
mix = voice + gm * music + gs * sfx

print(f"voice  gated RMS {db(V):7.2f} dBFS   peak {db(Vpk):6.2f} dBFS   (untouched)")
print(f"music  gated RMS {db(gm * M):7.2f} dBFS = {db(gm * M) - db(V):+.2f} dB vs voice   gain {db(gm):+.2f} dB")
print(f"sfx    gated RMS {db(gs * S):7.2f} dBFS = {db(gs * S) - db(V):+.2f} dB vs voice   gain {db(gs):+.2f} dB   "
      f"peak {db(gs * Spk):6.2f} dBFS = {gs * Spk / Vpk:.2f} x voice peak   ({'peak cap' if gs_peak < gs_level else 'level lock'})")
print(f"mix    peak {db(float(np.max(np.abs(mix)))):6.2f} dBFS, {n} samples = {n / SR:.3f} s")
wavfile.write(a.out, SR, mix.T.astype(np.float32))
print("wrote", a.out)
