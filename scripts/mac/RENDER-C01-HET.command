#!/bin/bash
# Mile 14 tập 1 — ghép CẢ TẬP C01 → C47 trên máy Mac. Bấm đúp trong Finder.
# Cần: gói 1 + gói 2 + gói 3 (3 đoạn đầu đã duyệt: C01–C08, C08b, C08c–C16, nằm ở out/mile14/dau/).
# C17–C19 render lại ở đây (động tác Cole mới); C20 → C47 dùng các đoạn RENDER-C26-HET.command đã làm (nếu thiếu thì chạy file đó trước).
# Kết quả: out/mile14/tap1-c01-c47.mp4
cd "$(dirname "$0")" || exit 1
set -o pipefail
say() { printf "\n== %s\n" "$*"; }
fail() { printf "\n!! %s\n" "$*"; read -r -p "Bấm Enter để đóng…"; exit 1; }
export PATH="/opt/homebrew/opt/ffmpeg-full/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v node >/dev/null && command -v ffmpeg >/dev/null || fail "Thiếu node/ffmpeg: chạy RENDER-C20-C25.command một lần trước"
[ -d node_modules ] || npm ci || fail "npm ci lỗi"
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --gl=angle --timeout=600000"
ENC="-c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000"
T0=$(date +%s)
for f in dau/c01-c08.mp4 dau/c08b.mp4 dau/c08c-c16.mp4; do [ -f out/mile14/$f ] || fail "Thiếu out/mile14/$f (giải nén gói 3 vào thư mục dự án)"; done
for f in c20-part c22-part c26-c28 c29-c35 c36-c40 c41-c46 c47-ket; do [ -f out/mile14/$f.mp4 ] || fail "Thiếu out/mile14/$f.mp4: chạy RENDER-C26-HET.command trước"; done

say "Render hình C17–C19 (Cole nói chuyện, động tác mới)"
npx remotion render Mile14-C17L-Raw out/mile14/c17-raw.mp4 $R || fail "Render C17 lỗi"
VOICE_DIR=audio/c17-c21 python3 scripts/mile14_c17_assets.py || fail "Âm thanh C17 lỗi"
ffmpeg -v error -y -i out/mile14/c17-raw.mp4 -i out/mile14/c17/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/c17/subs.ass:fontsdir=public/fonts[v]" -map "[v]" -map 1:a -r 30 $ENC -shortest out/mile14/c17-part.mp4 || fail "ffmpeg C17 lỗi"

say "Ghép cả tập C01 → C47"
LIST="dau/c01-c08 dau/c08b dau/c08c-c16 c17-part c20-part c22-part c26-c28 c29-c35 c36-c40 c41-c46 c47-ket"
ins="" fl="" i=0
for p in $LIST; do ins="$ins -i out/mile14/$p.mp4"; fl="$fl[$i:v]setsar=1,fps=30,format=yuv420p[v$i];[$i:a]aresample=48000,aformat=channel_layouts=stereo[a$i];"; i=$((i+1)); done
cc=""; for j in $(seq 0 $((i-1))); do cc="$cc[v$j][a$j]"; done
ffmpeg -v error -y $ins -filter_complex "${fl}${cc}concat=n=$i:v=1:a=1[v][a]" -map "[v]" -map "[a]" $ENC out/mile14/tap1-c01-c47.mp4 || fail "Ghép lỗi"
say "XONG sau $(( ($(date +%s) - T0) / 60 )) phút → out/mile14/tap1-c01-c47.mp4 ($(ffprobe -v error -show_entries format=duration -of csv=p=0 out/mile14/tap1-c01-c47.mp4 | cut -d. -f1) giây)"
open out/mile14/tap1-c01-c47.mp4
read -r -p "Bấm Enter để đóng…"
