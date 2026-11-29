#!/bin/bash
# ảnh thử C08b: render 4 khung mỗi thời điểm, giữ khung cuối, lồng fisheye
cd /home/user/pov-studio
OUT=out/mile14/c08b-probe; rm -rf $OUT; mkdir -p $OUT/seq
PROPS=${PROPS:-}
npx remotion render Mile14-C08b-Probe $OUT/seq --sequence --image-format=jpeg --jpeg-quality=85 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium ${PROPS:+--props="$PROPS"} > $OUT/log.txt 2>&1 || { echo FAIL >> $OUT/log.txt; exit 1; }
i=0
for f in $(ls $OUT/seq/*.jpeg | sort); do
  n=$((i % 4)); if [ $n -eq 3 ]; then k=$((i / 4)); ffmpeg -v error -y -i $f -vf "v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=960:h=540:interp=lanczos" $OUT/p$(printf %02d $k).jpg; fi
  i=$((i+1))
done
echo DONE >> $OUT/log.txt
