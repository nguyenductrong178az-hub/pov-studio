#!/bin/bash
# Ghost Scarecrow tập 1 — render liền Phần 6, 7, 8 trên iMac. Bấm đúp (lần đầu: chuột phải → Open).
cd ~/pov-studio-render/pov-studio || exit 1
for n in 6 7 8; do yes "" | bash scripts/mac/RENDER-SCARECROW-P$n.command || { say "Phần $n lỗi"; exit 1; }; cp out/scarecrow/p$n.mp4 ~/Downloads/Claude/scarecrow-p$n.mp4; done
say "Xong cả ba phần"
