#!/bin/bash
# Mile 14 C08c (vào số, lăn bánh, rẽ ra đường hạt 9): raw 1080p → âm thanh → fisheye → out/mile14/c08c-full.mp4
cd /home/user/pov-studio
mkdir -p out/mile14
LOG=out/mile14/c08c.log
npx remotion render Mile14-C08c-Raw out/mile14/c08c-raw.mp4 --scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium > $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
python3 scripts/mile14_c08c_assets.py >> $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
ffmpeg -v error -y -i out/mile14/c08c-raw.mp4 -i out/mile14/c08c/mix.wav -filter_complex "[0:v]v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/mile14/c08c-full.part.mp4 && mv out/mile14/c08c-full.part.mp4 out/mile14/c08c-full.mp4 && echo DONE >> $LOG
