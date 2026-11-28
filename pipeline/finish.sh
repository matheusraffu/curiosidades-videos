#!/usr/bin/env bash
# finish.sh "Title": join the shot files (concat demuxer, -c copy), master the mix with ONE linear gain to about
# -14 LUFS plus a -1.5 dBFS look-ahead peak limiter (no other processing), encode H.264 CRF 17 + AAC, then QA
# (freeze / black / loudness / duration) and out/qa_sheet.jpg.
set -euo pipefail
cd "$(dirname "$0")"
TITLE="${1:-149 a 0}"
TARGET="${TARGET:--14}"
SLUG=$(python3 -c "import sys,unicodedata,re; s=unicodedata.normalize('NFD',sys.argv[1]).encode('ascii','ignore').decode().lower(); print(re.sub(r'[^a-z0-9]+','-',s).strip('-'))" "$TITLE")
OUT=out; W=work
N=$(python3 -c "import json;print(len(json.load(open('$W/timeline.json'))['shots']))")

# 1. join the shots
: > $OUT/concat.txt
for i in $(seq -f "%02g" 1 "$N"); do
  f=$OUT/shots/shot$i.mp4; [ -f "$f" ] || { echo "missing $f"; exit 1; }
  echo "file '$PWD/$f'" >> $OUT/concat.txt
done
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i $OUT/concat.txt -c copy $OUT/video_raw.mp4

# 2. master: integrated loudness of the mix -> one linear gain to TARGET LUFS -> -1.5 dBFS limiter (delay-compensated),
#    run at 4x the sample rate so it also holds the peaks between samples (the AAC encode otherwise overshoots)
I=$(ffmpeg -hide_banner -nostats -i $W/mix.wav -af ebur128 -f null - 2>&1 | awk '/Summary:/{s=1} s && $1=="I:" {print $2; exit}')
GAIN=$(python3 -c "print(round($TARGET - ($I), 2))")
echo "mix integrated $I LUFS -> gain ${GAIN} dB"
ffmpeg -hide_banner -loglevel error -y -i $W/mix.wav \
  -af "aresample=192000,volume=${GAIN}dB,alimiter=limit=0.841395:attack=5:release=60:level=false:latency=true,aresample=48000" \
  -ar 48000 -c:a pcm_s24le $W/master.wav

# 3. encode
# optional burnt-in captions (CAPTIONS=work/captions.ass): drawn in this same encode, so the picture is encoded once
VF=(); [ -n "${CAPTIONS:-}" ] && { VF=(-vf "ass=${CAPTIONS}"); SLUG="${SLUG}-legendado"; }
ffmpeg -hide_banner -loglevel error -y -i $OUT/video_raw.mp4 -i $W/master.wav -map 0:v:0 -map 1:a:0 "${VF[@]}" \
  -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -profile:v high -level 4.2 \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart -metadata title="$TITLE" $OUT/$SLUG.mp4
echo "wrote $OUT/$SLUG.mp4"

# 4. QA
python3 qa.py $OUT/$SLUG.mp4 $W/voice.wav $W/timeline.json $OUT/qa_sheet.jpg "$GAIN"
