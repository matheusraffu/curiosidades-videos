#!/usr/bin/env python3
"""mix.py: the voice on top, always. The voice is untouched; music and SFX each get one gain set by perceived
loudness (K-weighted, gated, as in BS.1770), then the music ducks under the voice:

  music  MUSIC_LU below the voice (default -14 LU) with its 1-4 kHz "presence" band dipped (-5 dB) so it never masks
         the words, then a sidechain duck of DUCK_DB (default -6 dB) while the voice is speaking (attack 40 ms,
         release 350 ms). In the pauses the music comes back up to -14 LU; under the words it sits around -20 LU.
  sfx    SFX_LU below the voice (default -10 LU, measured on its loud parts), peaks capped at 0.6 x the voice peak.

Older mixes used unweighted RMS at -6 dB with no ducking: the bass-heavy music read quieter than it sounds and buried
the voice. The report lists music vs voice under the words and in the pauses so a bad mix is visible in the numbers.

  python3 mix.py voice.wav music.wav sfx.wav [--out mix.wav] [--music-lu -14] [--sfx-lu -10] [--duck-db -6]

Writes a 32-bit float WAV (it may exceed 0 dBFS; finish.sh applies the one master gain and the peak limiter).
"""
import argparse
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, lfilter
from dsp import SR, read_wav, st

ap = argparse.ArgumentParser()
ap.add_argument("voice")
ap.add_argument("music")
ap.add_argument("sfx")
ap.add_argument("--out", default="mix.wav")
ap.add_argument("--music-lu", type=float, default=-14.0, help="music loudness relative to the voice before ducking")
ap.add_argument("--sfx-lu", type=float, default=-10.0, help="sfx loudness (loud parts) relative to the voice")
ap.add_argument("--duck-db", type=float, default=-6.0, help="extra music gain while the voice speaks")
ap.add_argument("--dip-db", type=float, default=-5.0, help="music presence band (1-4 kHz) gain")
ap.add_argument("--sfx-peak", type=float, default=0.6, help="sfx peak cap relative to the voice peak")
a = ap.parse_args()


def load(p, n=None):
    x, sr = read_wav(p)
    assert sr == SR, (p, sr)
    x = st(x).astype(np.float64)
    if n is not None:
        x = np.pad(x, ((0, 0), (0, max(0, n - x.shape[1]))))[:, :n]
    return x


# ---- BS.1770 K-weighting (48 kHz coefficients) and gated loudness -------------------------------------------------
K1 = ([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585])
K2 = ([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621])


def kweight(x):
    return lfilter(*K2, lfilter(*K1, x, axis=-1), axis=-1)


def block_power(x, win=0.4, hop=0.1):
    k = kweight(x)
    p = (k ** 2).sum(0)  # channel power sum (L + R)
    w, h = int(win * SR), int(hop * SR)
    c = np.concatenate([[0.0], np.cumsum(p)])
    starts = np.arange(0, max(1, len(p) - w + 1), h)
    return (c[starts + w] - c[starts]) / w, starts


def loudness(x, mask=None):
    """gated loudness in LU (relative scale; -0.691 offset as in BS.1770). mask: per-block bool to restrict blocks"""
    P, _ = block_power(x)
    if mask is not None:
        P = P[mask[: len(P)]]
    P = P[P > 10 ** ((-70 + 0.691) / 10)]
    if not len(P):
        return -120.0
    P = P[P > np.mean(P) * 10 ** (-10 / 10)]
    return float(-0.691 + 10 * np.log10(np.mean(P)))


db = lambda v: 20 * np.log10(max(v, 1e-12))
voice = load(a.voice)
n = voice.shape[1]
music, sfx = load(a.music, n), load(a.sfx, n)

# ---- voice activity (20 ms RMS above the voice's level - 24 dB), smoothed into a duck envelope --------------------
hop = int(0.01 * SR)
vm = voice.mean(0)
frames = len(vm) // hop
rms = np.sqrt(np.array([np.mean(vm[i * hop:(i + 2) * hop] ** 2) + 1e-12 for i in range(frames)]))
thr = np.percentile(rms, 90) * 10 ** (-24 / 20)
active = rms > thr
hold = np.copy(active)
for i in range(1, len(active)):  # 150 ms hold bridges the gaps between words
    if not active[i] and hold[i - 1] and active[max(0, i - 15):i].any():
        hold[i] = True
target = np.where(hold, 10 ** (a.duck_db / 20), 1.0)
env = np.empty_like(target)
g = 1.0
att, rel = np.exp(-1 / 4.0), np.exp(-1 / 35.0)  # 40 ms attack, 350 ms release (10 ms frames)
for i, t in enumerate(target):
    g = t + (g - t) * (att if t < g else rel)
    env[i] = g
duck = np.interp(np.arange(n), np.arange(frames) * hop + hop, env)

# ---- music: presence dip, level lock, duck ------------------------------------------------------------------------
sos = butter(2, [1000, 4000], btype="bandpass", fs=SR, output="sos")
band = sosfiltfilt(sos, music, axis=-1)
music_eq = music + (10 ** (a.dip_db / 20) - 1) * band
Lv = loudness(voice)
gm = 10 ** ((Lv + a.music_lu - loudness(music_eq)) / 20)
music_out = music_eq * gm * duck

# ---- sfx: level lock on its loud parts, peak cap --------------------------------------------------------------------
Vpk, Spk = float(np.max(np.abs(voice))), float(np.max(np.abs(sfx))) + 1e-12
gs_level = 10 ** ((Lv + a.sfx_lu - loudness(sfx)) / 20)
gs_peak = a.sfx_peak * Vpk / Spk
gs = min(gs_level, gs_peak)
sfx_out = sfx * gs

mix = voice + music_out + sfx_out

# ---- report: music vs voice under the words and in the pauses -----------------------------------------------------
_, starts = block_power(voice)
blk_active = np.array([hold[min(frames - 1, (s + int(0.2 * SR)) // hop)] for s in starts])
Lm_under, Lm_gap = loudness(music_out, blk_active), loudness(music_out, ~blk_active)
print(f"voice  {Lv:7.2f} LU (K-weighted, gated)   peak {db(Vpk):6.2f} dBFS   (untouched)")
print(f"music  under the words {Lm_under - Lv:+6.1f} LU vs voice | in the pauses {Lm_gap - Lv:+6.1f} LU | "
      f"gain {db(gm):+.2f} dB, presence dip {a.dip_db:+.0f} dB, duck {a.duck_db:+.0f} dB")
print(f"sfx    {loudness(sfx_out) - Lv:+6.1f} LU vs voice   gain {db(gs):+.2f} dB   peak {gs * Spk / Vpk:.2f} x voice peak   "
      f"({'peak cap' if gs_peak < gs_level else 'level lock'})")
print(f"mix    peak {db(float(np.max(np.abs(mix)))):6.2f} dBFS, {n} samples = {n / SR:.3f} s")
if Lm_under - Lv > -14:
    print("WARNING: the music is too close to the voice under the words")
wavfile.write(a.out, SR, mix.T.astype(np.float32))
print("wrote", a.out)
