import sys, subprocess, re, numpy as np, sherpa_onnx
wav = sys.argv[1]; mdir = "/home/claude/asr_dl/sherpa-onnx-whisper-base"
thr = sys.argv[2] if len(sys.argv) > 2 else "-35dB"; dmin = sys.argv[3] if len(sys.argv) > 3 else "0.16"
out = subprocess.run(["ffmpeg","-v","info","-i",wav,"-af",f"silencedetect=n={thr}:d={dmin}","-f","null","-"],capture_output=True,text=True).stderr
ss = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]; se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
dur = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",wav],capture_output=True,text=True).stdout)
segs=[]; a=0.0
for s,e in zip(ss,se):
    if s - a > 0.05: segs.append((a,s))
    a=e
if dur - a > 0.05: segs.append((a,dur))
sr=16000
raw = subprocess.run(["ffmpeg","-v","error","-i",wav,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True,check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f"{mdir}/base-encoder.onnx", decoder=f"{mdir}/base-decoder.onnx", tokens=f"{mdir}/base-tokens.txt", language="pt", task="transcribe", num_threads=4)
def asr(a,b):
    z=np.zeros(int(0.15*sr),np.float32); s=rec.create_stream(); s.accept_waveform(sr,np.concatenate([z,x[int(a*sr):int(b*sr)],z])); rec.decode_stream(s); return s.result.text.strip()
for i,(a,b) in enumerate(segs):
    print(f"S{i:02d} {a:6.2f}-{b:6.2f}: {asr(max(0,a-0.04), b+0.04)}", flush=True)
