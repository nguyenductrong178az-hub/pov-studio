#!/bin/bash
# C17–C19 + C20–C21 (Lot.tsx chế độ arrive, nối liền C15): render thô → âm thanh → fisheye + phụ đề → ghép C14b…C21 để xem
cd /home/user/pov-studio
LOG=out/mile14/c17-c21.log
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium"
for pair in "Mile14-C17L-Raw:c17" "Mile14-C20L-Raw:c20"; do
  C=${pair%%:*}; P=${pair##*:}; O=out/mile14/$P-raw.mp4
  if [ ! -f $O.ok ] || [ -n "$RE" ]; then
    echo "== $C $(date +%T)" >> $LOG
    npx remotion render $C $O.part.mp4 $R >> $LOG 2>&1 && mv $O.part.mp4 $O && touch $O.ok || { echo "FAIL $C" >> $LOG; exit 1; }
  fi
done
python3 scripts/mile14_c17_assets.py >> $LOG 2>&1 && python3 scripts/mile14_c17_assets.py --c20 >> $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
for P in c17 c20; do
  ffmpeg -v error -y -i out/mile14/$P-raw.mp4 -i out/mile14/$P/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/$P/subs.ass[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/mile14/$P-part.mp4 || { echo FAIL >> $LOG; exit 1; }
done
ffmpeg -v error -y -i out/mile14/c14b-part.mp4 -i out/mile14/c15-part.mp4 -i out/mile14/c17-part.mp4 -i out/mile14/c20-part.mp4 -filter_complex "[0:v][0:a][1:v][1:a][2:v][2:a][3:v][3:a]concat=n=4:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out/mile14/c14b-c21.part.mp4 && mv out/mile14/c14b-c21.part.mp4 out/mile14/c14b-c21.mp4 && echo "ALLDONE $(date +%T)" >> $LOG
