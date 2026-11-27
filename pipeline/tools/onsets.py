# latest start t in [f0, f1] whose suffix transcript (t .. s1) still contains the needle -> word onset estimate
import sys, json, subprocess, numpy as np, sherpa_onnx, unicodedata
mdir, wav, jobs = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
sr = 16000
raw = subprocess.run(["ffmpeg","-v","error","-i",wav,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True,check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f"{mdir}/base-encoder.onnx", decoder=f"{mdir}/base-decoder.onnx",
        tokens=f"{mdir}/base-tokens.txt", language="pt", task="transcribe", num_threads=2)
norm = lambda s: unicodedata.normalize("NFD", s).encode("ascii","ignore").decode().lower().replace(" ", "")
def asr(a, b):
    z = np.zeros(int(0.15*sr), np.float32)
    s = rec.create_stream(); s.accept_waveform(sr, np.concatenate([z, x[int(a*sr):int(b*sr)], z])); rec.decode_stream(s); return s.result.text.strip()
for label, s1, needles, f0, f1 in jobs:
    best = None
    for t in np.arange(f0, f1, 0.04):
        txt = asr(t, s1)
        if any(n in norm(txt) for n in needles): best = (round(float(t), 2), txt)
    print(label, best, flush=True)
