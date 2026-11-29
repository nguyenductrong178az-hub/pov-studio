#!/bin/bash
# Mile 14 tập 1 — render C20–C21 (soi ghế phụ) + C22–C25 (cuốn sổ) trên máy Mac (dùng GPU của máy, nhanh hơn máy cloud nhiều)
# Bấm đúp file này trong Finder (lần đầu: chuột phải → Open). Kết quả: out/mile14/c20-c25.mp4
cd "$(dirname "$0")" || exit 1
set -o pipefail
say() { printf "\n== %s\n" "$*"; }
fail() { printf "\n!! %s\n" "$*"; read -r -p "Bấm Enter để đóng…"; exit 1; }

# 1. công cụ cần có
export PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" # ffmpeg-full: có libass để vẽ phụ đề
if ! command -v node >/dev/null || ! command -v ffmpeg >/dev/null; then
  if ! command -v brew >/dev/null; then
    fail "Máy chưa có Homebrew. Mở Terminal, dán dòng sau rồi chạy lại file này:
/bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
  fi
  say "Cài Node.js và ffmpeg bằng Homebrew (chỉ lần đầu, vài phút)"
  brew install node ffmpeg-full || fail "Không cài được node/ffmpeg"
fi
python3 -c "import numpy" 2>/dev/null || { say "Cài numpy cho Python"; python3 -m pip install --user numpy || fail "Không cài được numpy"; }
if [ ! -d node_modules ]; then say "Cài thư viện dự án (npm ci, chỉ lần đầu)"; npm ci || fail "npm ci lỗi"; fi

mkdir -p out/mile14
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --gl=angle --timeout=600000"
T0=$(date +%s)

# 2. hình thô (3D) — Full HD
say "Render hình C20–C21 (225 khung)"
npx remotion render Mile14-C20L-Raw out/mile14/c20-raw.mp4 $R || fail "Render C20 lỗi"
say "Render hình C22–C25 (498 khung)"
npx remotion render Mile14-C22-Raw out/mile14/c22-raw.mp4 $R || fail "Render C22 lỗi"

# 3. âm thanh + phụ đề (giọng trong thư mục audio/ của gói này)
say "Trộn âm thanh, phụ đề"
VOICE_DIR=audio/c17-c21 python3 scripts/mile14_c17_assets.py --c20 || fail "Âm thanh C20 lỗi"
VOICE_DIR=audio/c22-c46 python3 scripts/mile14_c22_assets.py || fail "Âm thanh C22 lỗi"

# 4. mắt cá 0.5x + phụ đề → ghép
say "Mắt cá + phụ đề + ghép"
for P in c20 c22; do
  ffmpeg -v error -y -i out/mile14/$P-raw.mp4 -i out/mile14/$P/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/$P/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/mile14/$P-part.mp4 || fail "ffmpeg $P lỗi"
done
ffmpeg -v error -y -i out/mile14/c20-part.mp4 -i out/mile14/c22-part.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out/mile14/c20-c25.mp4 || fail "Ghép lỗi"

say "XONG sau $(( ($(date +%s) - T0) / 60 )) phút → out/mile14/c20-c25.mp4"
open out/mile14/c20-c25.mp4
read -r -p "Bấm Enter để đóng…"
