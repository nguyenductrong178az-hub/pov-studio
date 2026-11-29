#!/bin/bash
# ảnh thử C14b–C16: TIMES="0 3 5.7" → mỗi thời điểm 4 khung, giữ khung cuối, fisheye; ghép lưới out/mile14/arr-probe/grid.jpg
cd /home/user/pov-studio
OUT=out/mile14/arr-probe; rm -rf $OUT/seq; mkdir -p $OUT/seq
T=$(echo $TIMES | tr ' ' ',')
N=$(( $(echo $TIMES | wc -w) * 4 ))
npx remotion render Mile14-C14b-Probe $OUT/seq --sequence --frames=0-$((N-1)) --image-format=jpeg --jpeg-quality=85 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium --props="{\"arr\":0,\"probe\":[$T]${EXTRA:+,$EXTRA}}" > $OUT/log.txt 2>&1 || { echo FAIL >> $OUT/log.txt; exit 1; }
rm -f $OUT/p*.jpg; i=0
for f in $(ls $OUT/seq/*.jpeg | sort); do
  n=$((i % 4)); if [ $n -eq 3 ]; then k=$((i / 4)); ffmpeg -v error -y -i $f -vf "v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=960:h=540:interp=lanczos" $OUT/p$(printf %02d $k).jpg; fi
  i=$((i+1))
done
echo DONE >> $OUT/log.txt
