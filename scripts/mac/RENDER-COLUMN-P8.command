#!/bin/bash
# The Column — Phần 8 (H8.01–H8.10, 26 s): ánh sáng dưới đáy + thẻ câu hỏi. Render trên iMac (GPU).
# Cần: public/column/conc-*.jpg + audio/column-p8.
# Bấm đúp file này trong Finder (lần đầu: chuột phải → Open). Kết quả: out/column/p8.mp4
cd "$(dirname "$0")/../.." 2>/dev/null || cd "$(dirname "$0")" || exit 1
[ -f package.json ] || cd "$(dirname "$0")"
set -o pipefail
say() { printf "\n== %s\n" "$*"; }
fail() { printf "\n!! %s\n" "$*"; read -r -p "Bấm Enter để đóng…"; exit 1; }

export PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v node >/dev/null && command -v ffmpeg >/dev/null || fail "Thiếu node/ffmpeg (brew install node ffmpeg-full)"
python3 -c "import numpy" 2>/dev/null || { say "Cài numpy"; python3 -m pip install --user numpy || fail "Không cài được numpy"; }
[ -d node_modules ] || { say "npm ci (lần đầu)"; npm ci || fail "npm ci lỗi"; }
for f in public/column/conc-wall.jpg public/column/conc-normal.jpg public/column/conc-roughness.jpg audio/column-p8/01-me.mp3; do
  [ -f "$f" ] || fail "Thiếu file $f (giải nén gói mô hình + giọng vào thư mục dự án)"
done

mkdir -p out/column
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --gl=angle --timeout=600000"
T0=$(date +%s)
say "Render hình Phần 8 (780 khung)"
npx remotion render Column-P8-Toon out/column/p8-raw.mp4 $R || fail "Render lỗi"
say "Thẻ câu hỏi cuối (ghép sau mắt cá)"
npx remotion still Column-P8-Card out/column/p8-card.png --scale=1 --gl=angle || fail "Render thẻ lỗi"
say "Âm thanh + phụ đề"
VOICE_DIR=audio/column-p8 python3 scripts/column_p8_assets.py || fail "Âm thanh lỗi"
say "Mắt cá 0.5x + phụ đề"
ffmpeg -v error -y -i out/column/p8-raw.mp4 -i out/column/p8/mix.wav -loop 1 -t 26 -i out/column/p8-card.png -filter_complex "[0:v]$FISH,ass=out/column/p8/subs.ass:fontsdir=public/fonts[f];[2:v]format=rgba,fade=in:st=22.2:d=0.6:alpha=1[c];[f][c]overlay=0:0:enable='gte(t,22.2)'[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/column/p8.mp4 || fail "ffmpeg lỗi"
say "XONG sau $(( ($(date +%s) - T0) / 60 )) phút → out/column/p8.mp4"
open out/column/p8.mp4
read -r -p "Bấm Enter để đóng…"
