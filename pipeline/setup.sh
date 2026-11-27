#!/usr/bin/env bash
# One-time setup in a fresh session: speech-recognition model for the narration timing.
set -e
M=/home/claude/asr_dl/sherpa-onnx-whisper-base
if [ ! -f "$M/base-encoder.onnx" ]; then
  mkdir -p /home/claude/asr_dl && cd /home/claude/asr_dl
  curl -sSL -o whisper-base.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-base.tar.bz2
  tar xjf whisper-base.tar.bz2 && rm -f whisper-base.tar.bz2
fi
python3 -c "import sherpa_onnx, numpy, scipy, PIL" 2>/dev/null || pip install --break-system-packages sherpa-onnx numpy scipy pillow
ls /opt/node-tools/node_modules/playwright >/dev/null && echo "setup ok"
