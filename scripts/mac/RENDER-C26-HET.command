#!/bin/bash
# Mile 14 tập 1 — render C26 → hết tập (C47) trên máy Mac. Bấm đúp trong Finder.
# Kết quả từng đoạn để xem/sửa: out/mile14/c26-c28.mp4, c29-c35.mp4, c36-c40.mp4, c41-c46.mp4, c47-ket.mp4
# Ghép: out/mile14/c26-c47.mp4 và out/mile14/c20-c47.mp4 (C20–C25 render lại cùng lúc)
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
ENC="-c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000"
T0=$(date +%s)

# C20–C25 render lại luôn (sửa xương hông áo của Cole 29.11 ảnh hưởng cả đoạn này)
say "Render hình C20–C25"
npx remotion render Mile14-C20L-Raw out/mile14/c20-raw.mp4 $R || fail "Render C20 lỗi"
npx remotion render Mile14-C22-Raw out/mile14/c22-raw.mp4 $R || fail "Render C22 lỗi"
VOICE_DIR=audio/c17-c21 python3 scripts/mile14_c17_assets.py --c20 || fail "Âm thanh C20 lỗi"
VOICE_DIR=audio/c22-c46 python3 scripts/mile14_c22_assets.py || fail "Âm thanh C22 lỗi"
for P in c20 c22; do
  ffmpeg -v error -y -i out/mile14/$P-raw.mp4 -i out/mile14/$P/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/$P/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 $ENC -shortest out/mile14/$P-part.mp4 || fail "ffmpeg $P lỗi"
done

# đoạn: mã cảnh | composition | tên file kết quả
for SEG in "c26 Mile14-C26-Raw c26-c28" "c29 Mile14-C29-Raw c29-c35" "c36 Mile14-C36-Raw c36-c40" "c41 Mile14-C41-Raw c41-c46"; do
  set -- $SEG
  say "Render hình $3"
  npx remotion render $2 out/mile14/$1-raw.mp4 $R || fail "Render $1 lỗi"
  say "Âm thanh, phụ đề $3"
  VOICE_DIR=audio/c22-c46 python3 scripts/mile14_$1_assets.py || fail "Âm thanh $1 lỗi"
  ffmpeg -v error -y -i out/mile14/$1-raw.mp4 -i out/mile14/$1/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/$1/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 $ENC -shortest out/mile14/$3.mp4 || fail "ffmpeg $1 lỗi"
done

say "Thẻ kết C47 (khung cuối C46 tối đi, câu hỏi A/B)"
python3 scripts/mile14_c47_endcard.py || fail "Thẻ kết lỗi"
ffmpeg -v error -y -sseof -0.1 -i out/mile14/c41-raw.mp4 -frames:v 1 -update 1 -vf "$FISH" out/mile14/c47/last.png || fail "Lấy khung cuối lỗi"
ffmpeg -v error -y -loop 1 -t 8 -i out/mile14/c47/last.png -i out/mile14/c47/rain.wav -filter_complex "[0:v]eq=saturation=0.7,colorchannelmixer=rr=0.4:gg=0.4:bb=0.4,ass=out/mile14/c47/card.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 $ENC -shortest out/mile14/c47-ket.mp4 || fail "ffmpeg thẻ kết lỗi"

say "Ghép C26 → C47"
LIST="c26-c28 c29-c35 c36-c40 c41-c46 c47-ket"
cat_parts() { # $1 = file ra, còn lại = các đoạn
  local out=$1; shift; local ins="" fl="" i=0
  for p in "$@"; do ins="$ins -i out/mile14/$p.mp4"; fl="$fl[$i:v][$i:a]"; i=$((i+1)); done
  ffmpeg -v error -y $ins -filter_complex "${fl}concat=n=$i:v=1:a=1[v][a]" -map "[v]" -map "[a]" $ENC out/mile14/$out.mp4
}
cat_parts c26-c47 $LIST || fail "Ghép lỗi"
if [ -f out/mile14/c20-part.mp4 ] && [ -f out/mile14/c22-part.mp4 ]; then
  say "Ghép thêm C20 → C47"
  cat_parts c20-c47 c20-part c22-part $LIST || fail "Ghép C20 lỗi"
fi
say "XONG sau $(( ($(date +%s) - T0) / 60 )) phút → out/mile14/c26-c47.mp4"
open out/mile14/c26-c47.mp4
read -r -p "Bấm Enter để đóng…"
