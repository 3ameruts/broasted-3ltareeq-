#!/usr/bin/env bash
# Renders the five clips (picture) and muxes each with its sound (tools/mix_clips.py) → out/<id>.mp4
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p out
for id in Clip3281 Clip3282 Clip3283 Clip3284 Clip3285; do
  npx remotion render src/index.ts $id out/$id-v.mp4 --concurrency=4 --log=error
  ffmpeg -v error -y -i out/$id-v.mp4 -i public/audio/$id.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/$id.mp4
  rm -f out/$id-v.mp4; echo "done $id"
done
