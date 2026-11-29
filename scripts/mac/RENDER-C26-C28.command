#!/bin/bash
# Mile 14 tập 1 — render C26–C28 (điện thoại của Cole) trên máy Mac. Bấm đúp trong Finder. Kết quả: out/mile14/c26-c28.mp4
# (cần gói 1 + gói 2 đã giải nén vào cùng thư mục; c22-part.mp4 của lần render trước dùng để ghép thử điểm nối C25→C26 nếu có)
cd "$(dirname "$0")" || exit 1
set -o pipefail
say() { printf "\n== %s\n" "$*"; }
fail() { printf "\n!! %s\n" "$*"; read -r -p "Bấm Enter để đóng…"; exit 1; }
export PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v node >/dev/null && command -v ffmpeg >/dev/null || fail "Thiếu node/ffmpeg: chạy RENDER-C20-C25.command một lần trước"
python3 -c "import numpy" 2>/dev/null || python3 -m pip install --user numpy || fail "Không cài được numpy"
[ -d node_modules ] || npm ci || fail "npm ci lỗi"
mkdir -p out/mile14
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --gl=angle --timeout=600000"
T0=$(date +%s)
say "Render hình C26–C28"
npx remotion render Mile14-C26-Raw out/mile14/c26-raw.mp4 $R || fail "Render C26 lỗi"
say "Âm thanh, phụ đề"
VOICE_DIR=audio/c22-c46 python3 scripts/mile14_c26_assets.py || fail "Âm thanh C26 lỗi"
say "Mắt cá + phụ đề"
ffmpeg -v error -y -i out/mile14/c26-raw.mp4 -i out/mile14/c26/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/c26/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/mile14/c26-c28.mp4 || fail "ffmpeg C26 lỗi"
if [ -f out/mile14/c22-part.mp4 ]; then
  say "Ghép thử C22–C28 để xem điểm nối"
  ffmpeg -v error -y -i out/mile14/c22-part.mp4 -i out/mile14/c26-c28.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out/mile14/c22-c28-noi.mp4
fi
say "XONG sau $(( ($(date +%s) - T0) / 60 )) phút → out/mile14/c26-c28.mp4"
open out/mile14/c26-c28.mp4
read -r -p "Bấm Enter để đóng…"
