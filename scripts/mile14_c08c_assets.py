#!/usr/bin/env python3
"""Mile 14 tập 1, C08c (2:16 → 2:17 AM): vào số D, lăn bánh ra khỏi bãi, rẽ trái qua hông đồn, ra đường hạt 9, tăng tốc.

Thời điểm đọc từ khối CTL trong src/scenes/mile14/Lot.tsx (hình và tiếng cùng một nguồn thời gian).
Không có thoại. Nguồn nhìn thấy của mọi tiếng:
  - cần số trên trụ lái kêu "cách" khi tay phải kéo xuống D,
  - máy xe (đang nổ từ C08b; vòng tua lên theo tốc độ, thấy kim đồng hồ tốc độ),
  - lốp trên mặt nhựa ướt của bãi/lối xe (xèo), rồi trên đường đất sỏi của đường hạt 9,
  - cần gạt quét một lượt (thấy cần gạt chạy),
  - mưa gõ trên mái/kính (thấy giọt nước đọng trên kính, hạt mưa trong đèn pha).
Nền đầu clip = đúng nền cuối C08b (cùng công thức, cùng hệ số mix lưu ở out/mile14/c08b/gain.json);
nền cuối clip = đúng nền đầu C09 (cùng công thức với scripts/mile14_c09_assets.py, mức tuyệt đối).
Đầu ra: out/mile14/c08c/mix.wav
"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c08c"
OUT.mkdir(parents=True, exist_ok=True)
src = (ROOT / "src/scenes/mile14/Lot.tsx").read_text(encoding="utf-8")
D = float(re.search(r"C08C_DURATION_S\s*=\s*([\d.]+)", src).group(1))
block = src[src.index("export const CTL = {"):]
block = block[:block.index("\n};")]
TL = {k: float(v) for k, v in re.findall(r"(\w+):\s*([\d.]+)\s*,", block)}
T0 = TL["cStart"]
TL = {k: v - T0 for k, v in TL.items()}  # giây trong clip
gpath = ROOT / "out/mile14/c08b/gain.json"
G_B = json.loads(gpath.read_text())["gain"] if gpath.exists() else 1.0
if not gpath.exists():
    print("! chưa có out/mile14/c08b/gain.json (chạy lại mile14_c08b_assets.py) → tạm dùng hệ số 1")

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(11)
t = np.arange(N) / SR
WIPE_UP = 0.45


def bandnoise(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(f, n)
    return y / (np.abs(y).max() + 1e-9)


def lowpass(x, hz):
    f = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    f *= 1 / (1 + (fr / hz) ** 4)
    return np.fft.irfft(f, len(x))


def smooth(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def env(n, a, r):
    e = np.ones(n)
    ka, kr = min(n, int(a * SR)), min(n, int(r * SR))
    if ka: e[:ka] = np.linspace(0, 1, ka)
    if kr: e[-kr:] *= np.linspace(1, 0, kr)
    return e


L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


# ---------------- tốc độ xe (đúng cSpeed trong Lot.tsx)
u = t
v = 5.2 * smooth(u, TL["cRoll"], 2.1) + 7.8 * smooth(u, 3.0, D)
acc = np.gradient(v, 1 / SR)
k_d = smooth(t + T0, 21.4, TL["cEnd"] + T0)  # = kDrive: nền chuyển dần sang nền C09

# ---------------- cần số: tay nắm núm (lách nhẹ), kéo xuống D (cách: chốt kim loại + nhựa)
k = np.arange(int(0.06 * SR)) / SR
add("lever-touch", TL["cGearA"] - 0.03, bandnoise(len(k), 1500, 5000) * np.exp(-k * 80), 0.05, pan=0.2)
k = np.arange(int(0.25 * SR)) / SR
clunk = (0.6 * np.sin(2 * np.pi * 420 * k) + 0.4 * np.sin(2 * np.pi * 1130 * k)) * np.exp(-k * 38) + 0.5 * bandnoise(len(k), 1800, 6000) * np.exp(-k * 120)
clunk += 0.5 * np.sin(2 * np.pi * 70 * k) * np.exp(-k * 25)  # hộp số vào khớp: thịch trầm
add("gear-D", TL["cGearB"], clunk, 0.2, pan=0.2)

# ---------------- cần gạt (giống C09)
n = int(2 * WIPE_UP * SR); k = np.arange(n) / SR
motor = (0.5 * np.sin(2 * np.pi * 95 * k) + 0.3 * np.sin(2 * np.pi * 190 * k)) * 0.35
squeak = bandnoise(n, 900, 3500) * (0.4 + 0.6 * np.abs(np.sin(np.pi * k / WIPE_UP)))
wip = (motor + 0.6 * squeak) * env(n, 0.04, 0.05)
for tc in (WIPE_UP, 2 * WIPE_UP - 0.02):
    i = int(tc * SR); kk = np.arange(min(1500, n - i))
    wip[i:i + len(kk)] += 0.9 * np.sin(2 * np.pi * 160 * kk / SR) * np.exp(-kk / 220)
add("wiper", TL["cWipe"], wip, 0.22)

# ---------------- nền đầu clip: y hệt nền cuối C08b (trong xe, cửa đóng, máy nổ không tải) × hệ số mix của C08b
rain_out = 0.12 * bandnoise(N, 900, 8000)
for _ in range(int(D * 280)):
    i = rng.integers(0, N - 500); kk = np.arange(500)
    rain_out[i:i + 500] += rng.uniform(0.05, 0.25) * bandnoise(500, 2000, 7000) * np.exp(-kk / 70)
roof = np.zeros(N)
for _ in range(int(D * 120)):
    i = rng.integers(0, N - 1500); kk = np.arange(1500) / SR
    roof[i:i + 1500] += rng.uniform(0.1, 0.4) * np.sin(2 * np.pi * rng.uniform(700, 1600) * kk) * np.exp(-kk * 140)
roof = 0.4 * roof + 0.05 * bandnoise(N, 200, 1500)
muffled = lowpass(rain_out, 600) * 1.6
# máy: một máy duy nhất, vòng tua 31 Hz (không tải) → 38 + 3,2·v (như C09), thêm tải khi tăng tốc
f_idle = 31.0
f_drive = 38 + 3.2 * v + 5.0 * np.clip(acc, 0, None)
f = f_idle + (f_drive - f_idle) * smooth(t, TL["cRoll"] - 0.1, TL["cRoll"] + 0.6)
ph = 2 * np.pi * np.cumsum(f) / SR
eng_b = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t)) + 0.35 * bandnoise(N, 40, 300)
eng_b *= 0.11 * (1 + 0.6 * smooth(t, TL["cRoll"], TL["cRoll"] + 0.8) * (1 - k_d))  # rồ lên khi nhả phanh, đạp ga
bed_b = 0.8 * (rain_out * 0.09 + muffled * 0.25) + roof * 0.5 + eng_b

# ---------------- nền cuối clip: y hệt nền đầu C09 (máy + lốp đất + sỏi + mưa trên kính), mức tuyệt đối
eng_d = 0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph + 0.3) + 0.15 * np.sin(3 * ph)
eng_d = eng_d * 0.5 + 0.5 * bandnoise(N, 40, 220) * 0.6
dirt = smooth(t, TL["cAsphaltEnd"] - 0.1, TL["cAsphaltEnd"] + 0.15)
tires = bandnoise(N, 150, 1800) * (0.15 + 0.85 * (v / 13)) * (0.4 + 0.6 * dirt)
hiss = bandnoise(N, 1200, 6500) * (v / 13) ** 0.8 * (1 - dirt)  # lốp xèo trên mặt nhựa ướt (bãi, lối xe)
gravel = np.zeros(N)
for _ in range(int(D * 90)):
    i = rng.integers(0, N - 600); kk = np.arange(600)
    gravel[i:i + 600] += rng.uniform(0.1, 0.4) * (v[i] / 13) * bandnoise(600, 1500, 6000) * np.exp(-kk / 90)
gravel *= dirt
rain_d = 0.1 * bandnoise(N, 1200, 7000)
for _ in range(int(D * 120)):
    i = rng.integers(0, N - 800); kk = np.arange(800)
    rain_d[i:i + 800] += rng.uniform(0.1, 0.45) * np.sin(2 * np.pi * rng.uniform(1800, 4500) * kk / SR) * np.exp(-kk / rng.uniform(50, 120))
bed_d = 0.09 * eng_d + 0.05 * tires + 0.05 * gravel + 0.07 * rain_d

# lốp lăn ở đầu clip (trước khi nền chuyển sang C09) theo mức của nền C08b
roll_b = (0.05 * tires + 0.04 * hiss) / max(G_B, 1e-6) * smooth(t, TL["cRoll"], TL["cRoll"] + 0.4)
bed = (1 - k_d) * G_B * (bed_b + roll_b) + k_d * (bed_d + 0.04 * hiss)
L_ += bed
R_ += bed * (1 - 0.05 * k_d)

bad = [f"{kd} {a:.2f}" for kd, a, b in placed if a < 0 or a > D]
if bad:
    raise SystemExit("SFX check failed (ngoài clip): " + ", ".join(bad))
mix = np.stack([L_, R_], 1)
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(OUT / "mix.wav")], input=pcm.tobytes(), check=True)
print(f"→ {OUT}/mix.wav · {D:.1f} s · {len(placed)} hiệu ứng + máy/lốp/mưa · hệ số nền C08b {G_B:.3f} · đỉnh {pk:.2f}")
