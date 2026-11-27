#!/usr/bin/env python3
"""For every narration/<slug>.txt without narration/<slug>.mp3: call ElevenLabs text-to-speech with the channel voice
and write narration/<slug>.mp3 (MP3 44.1 kHz 128 kbps) plus narration/<slug>.json with what was used.

Voice: repo variable VOICE_ID if set, otherwise looked up by VOICE_NAME (default "Matheus").
Model: repo variable MODEL_ID if set, otherwise the newest text-to-speech model whose id/name contains MODEL_HINT
(default "v4"), falling back to eleven_v3 and then eleven_multilingual_v2.
Settings: stability 0.5, similarity 0.75 (the same used in the ElevenLabs site)."""
import json, os, pathlib, sys, time, urllib.error, urllib.request

KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()
API = "https://api.elevenlabs.io/v1"


def call(path, data=None, accept="application/json"):
    req = urllib.request.Request(API + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"xi-api-key": KEY, "Content-Type": "application/json", "Accept": accept})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        body = e.read()[:600].decode("utf-8", "replace")
        raise RuntimeError(f"HTTP {e.code} on {path}: {body}") from None


def pick_voice():
    vid = os.environ.get("VOICE_ID", "").strip()
    if vid:
        return {"voice_id": vid, "name": os.environ.get("VOICE_NAME", "") or vid}
    want = (os.environ.get("VOICE_NAME") or "Matheus").lower()
    voices = json.loads(call("/voices"))["voices"]
    v = next((v for v in voices if v["name"].lower() == want), None) or \
        next((v for v in voices if want in v["name"].lower()), None)
    if not v:
        sys.exit(f"voice {want!r} not found; available: {[v['name'] for v in voices]}")
    return v


def pick_model():
    mid = os.environ.get("MODEL_ID", "").strip()
    if mid:
        return list(dict.fromkeys([mid, "eleven_v3", "eleven_multilingual_v2"]))
    hint = (os.environ.get("MODEL_HINT") or "v4").lower()
    order = []
    try:
        models = [m for m in json.loads(call("/models")) if m.get("can_do_text_to_speech", True)]
        order += [m["model_id"] for m in models if hint in (m["model_id"] + " " + m.get("name", "")).lower()]
    except Exception as e:  # key without models permission: fall back to known ids
        print("model list unavailable:", e)
        order.append(f"eleven_{hint}")
    for fallback in ("eleven_v3", "eleven_multilingual_v2"):
        if fallback not in order:
            order.append(fallback)
    return order


pathlib.Path("narration/ERRORS.txt").unlink(missing_ok=True)
todo = [p for p in sorted(pathlib.Path("narration").glob("*.txt")) if not p.with_suffix(".mp3").exists()]
if not todo:
    sys.exit(print("nothing to do"))
if not KEY:
    msg = "ELEVENLABS_API_KEY secret is missing (Settings -> Secrets and variables -> Actions)"
    pathlib.Path("narration/ERRORS.txt").write_text(msg + "\n", encoding="utf-8")
    sys.exit(msg)
try:
    voice = pick_voice()
    models = pick_model()
except Exception as e:
    pathlib.Path("narration/ERRORS.txt").write_text(f"{e}\n", encoding="utf-8")
    sys.exit(str(e))
print("voice:", voice["name"], voice["voice_id"], "| models to try:", models)

failed = []
for p in todo:
    text = p.read_text(encoding="utf-8").strip()
    audio, used, last = None, None, None
    for model in models:
        body = {"text": text, "model_id": model, "voice_settings": {"stability": 0.5, "similarity_boost": 0.75}}
        for attempt in range(3):
            try:
                audio = call(f"/text-to-speech/{voice['voice_id']}?output_format=mp3_44100_128", body, accept="audio/mpeg")
                used = model
                break
            except Exception as e:
                last = str(e)
                print("attempt failed:", p.name, model, last)
                if "HTTP 4" in last and "429" not in last:
                    break  # this model/voice combination is refused: try the next model
                time.sleep(10 * (attempt + 1))
        if audio:
            break
    if not audio:
        failed.append(f"{p.name}: {last}")
        continue
    p.with_suffix(".mp3").write_bytes(audio)
    p.with_suffix(".json").write_text(json.dumps(
        {"voice": voice["name"], "voice_id": voice["voice_id"], "model": used, "chars": len(text),
         "made": time.strftime("%Y-%m-%d %H:%M:%S")}, ensure_ascii=False))
    print("ok", p.name, len(audio), "bytes with", used)

if failed:
    pathlib.Path("narration/ERRORS.txt").write_text("\n".join(failed) + "\n", encoding="utf-8")
    sys.exit("failed: " + "; ".join(failed))
