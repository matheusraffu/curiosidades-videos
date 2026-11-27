#!/usr/bin/env python3
"""Phrase and word timings for the short.

  python3 timing.py voice.(mp3|m4a|ogg|wav) script.txt --out work     -> aligned to the recorded voice
  python3 timing.py --estimate script.txt --out work                  -> placeholder from the script alone

Without speech recognition, the script's phrases (split at punctuation) are aligned to silence-detected speech
segments: boundaries go where the syllable share says they should, snapped to the nearest real pause (sentence ends
must land in a pause). Words are spread inside each phrase by syllables. Writes work/phrases.json and web/timing.js.
"""
import argparse
import json
import os
import re
import subprocess

import numpy as np

VOW = "aeiouáéíóúâêôãõàüy"


UNI = "zero um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezesseis dezessete dezoito dezenove".split()
DEZ = "_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split()
CEN = "_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos".split()


def num_pt(n):  # spoken Portuguese for a number, only used to count its syllables
    if n < 20: return UNI[n]
    if n < 100: return DEZ[n // 10] + ("" if n % 10 == 0 else " e " + UNI[n % 10])
    if n == 100: return "cem"
    if n < 1000: return CEN[n // 100] + ("" if n % 100 == 0 else " e " + num_pt(n % 100))
    k, r = divmod(n, 1000)
    return ("mil" if k == 1 else num_pt(k) + " mil") + ("" if r == 0 else (" e " if r < 100 or r % 100 == 0 else " ") + num_pt(r))


def syllables(word):
    if re.fullmatch(r"\d+", word):
        return sum(syllables(x) for x in num_pt(int(word)).split())
    w = word.lower()
    groups = re.findall(f"[{VOW}]+", w)
    n = 0
    for g in groups:  # Portuguese: most vowel pairs are one syllable, a few hiatus pairs are two
        n += 1 + (1 if re.search("ia$|ua$|io$|ea$|eo$|oa$", g) and len(g) == 2 and g not in ("ia",) else 0)
    return max(1, n)


def phrases_of(script):
    out = []
    lines = [ln.strip() for ln in script.splitlines() if ln.strip()]
    for li, line in enumerate(lines):
        for p in re.findall(r"[^.,:;!?]+[.,:;!?]?", line):
            p = p.strip()
            if not p:
                continue
            words = re.findall(r"[\wÀ-ÿ'-]+", p)
            out.append({"text": p, "line": li, "end": p[-1] if p[-1] in ".,:;!?" else "", "words": words,
                        "syl": [syllables(w) for w in words]})
    return out


def speech_segments(path, sr=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    hop = int(0.01 * sr)
    n = len(x) // hop
    e = np.array([np.sqrt(np.mean(x[i * hop:(i + 2) * hop] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(e)
    floor = np.percentile(db, 8)
    thr = max(floor + 12, np.percentile(db, 60) - 22, -50)
    on = db > thr
    # hangover: bridge gaps shorter than 160 ms, drop blips shorter than 60 ms
    segs, i = [], 0
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]:
                j += 1
            segs.append([i * 0.01, j * 0.01])
            i = j
        else:
            i += 1
    merged = []
    for s in segs:
        if merged and s[0] - merged[-1][1] < 0.16:
            merged[-1][1] = s[1]
        else:
            merged.append(s)
    merged = [s for s in merged if s[1] - s[0] > 0.06]
    return merged, len(x) / sr


def align(ph, segs, total):
    syl = [sum(p["syl"]) for p in ph]
    allsyl = sum(syl)
    speech = sum(b - a for a, b in segs)

    def real_at(st):  # speech-time -> real time
        acc = 0.0
        for a, b in segs:
            if acc + (b - a) >= st:
                return a + (st - acc)
            acc += b - a
        return segs[-1][1]

    gaps = [((segs[k][1] + segs[k + 1][0]) / 2, segs[k + 1][0] - segs[k][1], segs[k][1], segs[k + 1][0]) for k in range(len(segs) - 1)]
    bounds, prev, acc = [], segs[0][0], 0
    for k in range(len(ph) - 1):
        acc += syl[k]
        exp = real_at(speech * acc / allsyl)
        strong = ph[k]["end"] in ".:;!?"
        tol = 1.2 if strong else 0.45
        cand = [g for g in gaps if g[0] > prev + 0.2 and abs(g[0] - exp) < tol]
        if cand:
            g = min(cand, key=lambda g: abs(g[0] - exp) - (0.15 * g[1] if strong else 0))
            bounds.append((g[2], g[3]))
            prev = g[0]
        else:
            bounds.append((exp, exp))
            prev = exp
    out = []
    a = segs[0][0]
    for k, p in enumerate(ph):
        b = bounds[k][0] if k < len(bounds) else segs[-1][1]
        out.append((a, b))
        if k < len(bounds):
            a = bounds[k][1]
    return out


def words_in(p, a, b, segs, fix=None):
    # speech parts of [a, b]; spread words by syllables over speech time only
    parts = [(max(a, s0), min(b, s1)) for s0, s1 in segs if s1 > a and s0 < b] or [(a, b)]
    sp = sum(y - x for x, y in parts)
    tot = sum(p["syl"])

    def real(st):
        acc = 0.0
        for x, y in parts:
            if acc + (y - x) >= st - 1e-9:
                return x + (st - acc)
            acc += y - x
        return parts[-1][1]

    def inv(t):  # real time -> speech time inside the parts
        acc = 0.0
        for x, y in parts:
            if t <= y:
                return acc + max(0.0, t - x)
            acc += y - x
        return sp

    # anchors: speech-time positions of word starts we know (from fix), plus both ends of the phrase
    cum = [0]
    for s in p["syl"]:
        cum.append(cum[-1] + s)
    anc = {0: 0.0, len(p["words"]): sp}
    for wi, t in (fix or {}).items():
        anc[wi] = inv(t)
    keys = sorted(anc)

    def st_of(i):  # speech-time start of word i, syllable-spread between the surrounding anchors
        if i in anc:
            return anc[i]
        lo = max(k for k in keys if k < i); hi = min(k for k in keys if k > i)
        return anc[lo] + (anc[hi] - anc[lo]) * (cum[i] - cum[lo]) / max(1e-9, cum[hi] - cum[lo])

    out = []
    for i, w in enumerate(p["words"]):
        out.append({"w": w, "a": round(real(st_of(i)), 3), "b": round(real(st_of(i + 1)), 3)})
    return out


def estimate(ph, rate=4.7):
    t, out = 0.25, []
    for p in ph:
        d = sum(p["syl"]) / rate
        out.append((t, t + d))
        t += d + (0.5 if p["end"] in ".:;!?" else 0.22 if p["end"] == "," else 0.05)
    return out, t + 0.6


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio", nargs="?")
    ap.add_argument("script")
    ap.add_argument("--estimate", action="store_true")
    ap.add_argument("--spans", help="json {spans: [[a, b]...] per phrase, fix: [[line, word, t]...]} checked against a transcript")
    ap.add_argument("--out", default="work")
    ap.add_argument("--web", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "web", "timing.js"))
    a = ap.parse_args()
    ph = phrases_of(open(a.script, encoding="utf-8").read())
    if a.estimate or not a.audio:
        spans, total = estimate(ph)
        segs = [s for s in spans]
    else:
        segs, total = speech_segments(a.audio)
        spans = align(ph, segs, total)
    fixes = {}
    if a.spans:
        sj = json.load(open(a.spans, encoding="utf-8"))
        assert len(sj["spans"]) == len(ph), (len(sj["spans"]), len(ph))
        spans = [(max(x, segs[0][0]) if i == 0 else x, y) for i, (x, y) in enumerate(sj["spans"])]
        for line, word, t in sj.get("fix", []):
            for k, p in enumerate(ph):
                if p["line"] == line and word in [w.lower() for w in p["words"]]:
                    fixes.setdefault(k, {})[[w.lower() for w in p["words"]].index(word)] = t
                    break
    res = []
    for k, (p, (s, e)) in enumerate(zip(ph, spans)):
        res.append({"text": p["text"], "line": p["line"], "a": round(s, 3), "b": round(e, 3), "words": words_in(p, s, e, segs, fixes.get(k))})
    os.makedirs(a.out, exist_ok=True)
    doc = {"duration": round(total, 3), "phrases": res, "segments": [[round(x, 3), round(y, 3)] for x, y in segs]}
    json.dump(doc, open(os.path.join(a.out, "phrases.json"), "w"), ensure_ascii=False, indent=1)
    with open(a.web, "w") as fh:
        fh.write("// generated by timing.py\nexport const DURATION = %s;\nexport const PHRASES = %s;\n"
                 % (doc["duration"], json.dumps(res, ensure_ascii=False)))
    for r in res:
        print(f'{r["a"]:6.2f}-{r["b"]:6.2f}  {r["text"]}')
    print("duration", doc["duration"], "frames", round(doc["duration"] * 30))


if __name__ == "__main__":
    main()
