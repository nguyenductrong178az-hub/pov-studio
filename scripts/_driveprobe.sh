#!/bin/bash
# ảnh thử C09–C14: COMP + danh sách khung; mỗi khung render 4 khung liền, giữ khung cuối, fisheye
cd /home/user/pov-studio
COMP=$1; shift
OUT=out/mile14/drive-probe; rm -rf $OUT; mkdir -p $OUT
k=0
for F in "$@"; do
  npx remotion render $COMP $OUT/s$k --sequence --frames=$F-$((F+3)) --image-format=jpeg --jpeg-quality=85 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium > $OUT/log$k.txt 2>&1 || { echo FAIL $F; continue; }
  last=$(ls $OUT/s$k/*.jpeg | sort | tail -1)
  ffmpeg -v error -y -i $last -vf "v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=960:h=540:interp=lanczos" $OUT/p$k.jpg
  k=$((k+1))
done
echo DONE
