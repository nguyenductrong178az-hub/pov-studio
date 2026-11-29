#!/bin/bash
# Mile 14 C08b (ra xe): raw 1080p → âm thanh → fisheye → out/mile14/c08b-full.mp4
cd /home/user/pov-studio
mkdir -p out/mile14
LOG=out/mile14/c08b.log
npx remotion render Mile14-C08b-Raw out/mile14/c08b-raw.mp4 --scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium > $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
python3 scripts/mile14_c08b_assets.py >> $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
ffmpeg -v error -y -i out/mile14/c08b-raw.mp4 -i out/mile14/c08b/mix.wav -filter_complex "[0:v]v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos,ass=out/mile14/c08b/subs.ass[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/mile14/c08b-full.part.mp4 && mv out/mile14/c08b-full.part.mp4 out/mile14/c08b-full.mp4 && echo DONE >> $LOG
