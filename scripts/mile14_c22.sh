#!/bin/bash
# C22–C25 (cuốn sổ, Lot.tsx chế độ arrive, nối liền C21): render thô → âm thanh → fisheye + phụ đề → ghép C20 + C22 để xem điểm nối
cd /home/user/pov-studio
LOG=out/mile14/c22.log
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium"
O=out/mile14/c22-raw.mp4
if [ ! -f $O.ok ] || [ -n "$RE" ]; then
  echo "== Mile14-C22-Raw $(date +%T)" >> $LOG
  npx remotion render Mile14-C22-Raw $O.part.mp4 $R >> $LOG 2>&1 && mv $O.part.mp4 $O && touch $O.ok || { echo "FAIL" >> $LOG; exit 1; }
fi
python3 scripts/mile14_c22_assets.py >> $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
ffmpeg -v error -y -i $O -i out/mile14/c22/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/c22/subs.ass[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/mile14/c22-part.mp4 || { echo FAIL >> $LOG; exit 1; }
ffmpeg -v error -y -i out/mile14/c20-part.mp4 -i out/mile14/c22-part.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out/mile14/c20-c25.part.mp4 && mv out/mile14/c20-c25.part.mp4 out/mile14/c20-c25.mp4 && echo "ALLDONE $(date +%T)" >> $LOG
