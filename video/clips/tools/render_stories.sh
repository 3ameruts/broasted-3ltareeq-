#!/usr/bin/env bash
# Renders the eight story versions and muxes each with its sound (tools/mix_stories.py) → out/story/<id>.mp4
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p out/story
for id in Story3281 Story3282 Story3283 Story3284 Story3285 Story5412 Story5413 Story5414; do
  npx remotion render src/index.ts $id out/story/$id-v.mp4 --concurrency=4 --log=error
  ffmpeg -v error -y -i out/story/$id-v.mp4 -i public/audio/$id.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/story/$id.mp4
  rm -f out/story/$id-v.mp4; echo "done $id"
done
