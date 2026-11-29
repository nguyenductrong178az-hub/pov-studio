# Clip C13–C16: C13–C14 (Drive.tsx, part2) + C15–C16 (Scene.tsx, walk), mỗi phần fisheye + phụ đề rồi nối liền (cắt thẳng)
cd /home/user/pov-studio
LOG=out/mile14/c13.log
FISH="v360=input=flat:ih_fov=130:iv_fov=100.6:output=fisheye:h_fov=115:v_fov=64.7:w=1920:h=1080:interp=lanczos"
R="--scale=1 --crf=14 --concurrency=1 --timeout=600000 --browser-executable=/opt/pw-browsers/chromium"
npx remotion render Mile14-C13-Raw out/mile14/c13-raw.mp4 $R > $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
npx remotion render Mile14-C15-Raw out/mile14/c15-raw.mp4 $R >> $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
python3 scripts/mile14_c09_assets.py --part2 >> $LOG 2>&1 && python3 scripts/mile14_c15_assets.py >> $LOG 2>&1 || { echo FAIL >> $LOG; exit 1; }
for P in c13 c15; do
  ffmpeg -v error -y -i out/mile14/$P-raw.mp4 -i out/mile14/$P/mix.wav -filter_complex "[0:v]$FISH,ass=out/mile14/$P/subs.ass[v]" -map "[v]" -map 1:a -r 30 -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest out/mile14/$P-part.mp4 || { echo FAIL >> $LOG; exit 1; }
done
ffmpeg -v error -y -i out/mile14/c13-part.mp4 -i out/mile14/c15-part.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k out/mile14/c13-c16.part.mp4 && mv out/mile14/c13-c16.part.mp4 out/mile14/c13-c16.mp4 && echo DONE >> $LOG
