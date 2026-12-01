#!/bin/bash
# Ghost Scarecrow tập 1 — Phần 7 (G26–G30, 30,2 s): xe bố tới, tắt đèn, chui vào xe, nó cào dọc thân xe rồi bỏ đi. Render trên iMac (GPU).
# Cần: gói mô hình + giọng ghost-scarecrow (public/scarecrow, public/mile14/tree*.bin + talk-c.fbx, audio/scarecrow-p7).
# Bấm đúp file này trong Finder (lần đầu: chuột phải → Open). Kết quả: out/scarecrow/p7.mp4
cd "$(dirname "$0")/../.." 2>/dev/null || cd "$(dirname "$0")" || exit 1
[ -f package.json ] || cd "$(dirname "$0")"
set -o pipefail
say() { printf "\n== %s\n" "$*"; }
fail() { printf "\n!! %s\n" "$*"; read -r -p "Bấm Enter để đóng…"; exit 1; }

export PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v node >/dev/null && command -v ffmpeg >/dev/null || fail "Thiếu node/ffmpeg (brew install node ffmpeg-full)"
python3 -c "import numpy" 2>/dev/null || { say "Cài numpy"; python3 -m pip install --user numpy || fail "Không cài được numpy"; }
[ -d node_modules ] || { say "npm ci (lần đầu)"; npm ci || fail "npm ci lỗi"; }
for f in public/scarecrow/scarecrow.glb public/scarecrow/bus_stand.fbx public/scarecrow/streetlight.fbx public/scarecrow/windmill.obj public/scarecrow/phone.fbx public/mile14/tree1.bin public/mile14/talk-c.fbx audio/scarecrow-p7/01-me.mp3 public/scarecrow/car.fbx; do
  [ -f "$f" ] || fail "Thiếu file $f (giải nén gói mô hình + giọng vào thư mục dự án)"
done

mkdir -p out/scarecrow
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --gl=angle --timeout=600000"
T0=$(date +%s)
say "Render hình Phần 6 (954 khung)"
npx remotion render Scarecrow-P7-Raw out/scarecrow/p7-raw.mp4 $R || fail "Render lỗi"
say "Âm thanh + phụ đề"
VOICE_DIR=audio/scarecrow-p7 python3 scripts/scarecrow_p7_assets.py || fail "Âm thanh lỗi"
say "Mắt cá 0.5x + phụ đề"
ffmpeg -v error -y -i out/scarecrow/p7-raw.mp4 -i out/scarecrow/p7/mix.wav -filter_complex "[0:v]$FISH,ass=out/scarecrow/p7/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/scarecrow/p7.mp4 || fail "ffmpeg lỗi"
say "XONG sau $(( ($(date +%s) - T0) / 60 )) phút → out/scarecrow/p7.mp4"
open out/scarecrow/p7.mp4
read -r -p "Bấm Enter để đóng…"
