#!/bin/bash
# The Column · Phần 1: render đầy đủ trên máy cloud (không GPU, ~25 phút). Kết quả out/column/p1.mp4
cd "$(dirname "$0")/.."
set -o pipefail
mkdir -p out/column
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
BROWSER=${BROWSER:-/opt/pw-browsers/chromium}
npx remotion render Column-P1-Raw out/column/p1-raw.mp4 --scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=$BROWSER > out/column/p1-render.log 2>&1 || { echo FAIL >> out/column/p1-render.log; exit 1; }
VOICE_DIR=out/audio/column-p1 python3 scripts/column_p1_assets.py || exit 1
ffmpeg -v error -y -i out/column/p1-raw.mp4 -i out/column/p1/mix.wav -filter_complex "[0:v]$FISH,ass=out/column/p1/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/column/p1.mp4 && echo DONE >> out/column/p1-render.log
