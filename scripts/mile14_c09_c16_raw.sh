#!/bin/bash
# render hình thô C09–C16 (4 clip riêng), mỗi clip ghi .part rồi đổi tên; bỏ qua clip đã có (RE=1 để làm lại)
cd /home/user/pov-studio
LOG=out/mile14/c09-c16-raw.log
R="--scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium"
for pair in "Mile14-C14b-Raw:c14b-raw" "Mile14-C15-Raw:c15-raw" "Mile14-C13-Raw:c13-raw" "Mile14-C09-Raw:c09-raw"; do
  C=${pair%%:*}; O=out/mile14/${pair##*:}.mp4
  [ -f $O.ok ] && [ -z "$RE" ] && continue
  echo "== $C $(date +%T)" >> $LOG
  npx remotion render $C $O.part.mp4 $R >> $LOG 2>&1 && mv $O.part.mp4 $O && touch $O.ok || { echo "FAIL $C" >> $LOG; exit 1; }
done
echo "ALLDONE $(date +%T)" >> $LOG
