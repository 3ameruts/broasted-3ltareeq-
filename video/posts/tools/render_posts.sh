#!/usr/bin/env bash
# renders the 10 posts as 2160x2700 PNGs (4:5, crisp on FB/IG)
set -euo pipefail
cd "$(dirname "$0")/.."
export REMOTION_BROWSER="${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}"
mkdir -p out
for n in ${@:-01 02 03 04 05 06 07 08 09 10}; do
  npx remotion still src/index.ts "Post$n" "out/post-$n.png" --frame=0 --scale=${SCALE:-2} --browser-executable="$REMOTION_BROWSER" --log=error
done
