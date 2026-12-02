#!/bin/bash
# Đoạn thử POV đi bộ (10,4 s, không tiếng) — render trên iMac. Kết quả: out/column/pov-walk-test.mp4
cd "$(dirname "$0")/../.." 2>/dev/null || cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -d node_modules ] || npm ci || exit 1
mkdir -p out/column
npx remotion render POV-Walk-Test out/column/pov-walk-test.mp4 --scale=1 --crf=16 --concurrency=1 --gl=angle --timeout=600000 && open out/column/pov-walk-test.mp4
read -r -p "Bấm Enter để đóng…"
