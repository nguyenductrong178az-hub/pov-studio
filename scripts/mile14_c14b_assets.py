#!/usr/bin/env python3
"""Mile 14 tập 1, C14b–C14d (2:17 → 2:18 AM): rời đường hạt 9 rẽ phải vào đường đất rừng thông, thấy bán tải + xe Cole,
dừng, về số P, rút đèn pin, mở cửa, bước xuống sỏi bùn, kéo đóng cửa, bước tới chỗ bắt đầu C15.

Thời điểm đọc từ khối ATL trong src/scenes/mile14/Lot.tsx (hình và tiếng cùng một nguồn thời gian).
Nguồn nhìn thấy của mọi tiếng:
  - máy xe (đang nổ từ C14; vòng tua theo tốc độ, không tải khi dừng), lốp trên đường nhựa → đường đất sỏi,
  - cần gạt quét một lượt (thấy cần gạt chạy), mưa gõ mái/kính (thấy giọt nước, hạt mưa trong đèn pha),
  - cần số "cạch" khi tay phải đẩy lên P, bao đèn pin bật nút + đèn pin rút ra (tay phải ở thắt lưng),
  - lẫy cửa "cạch", gioăng cửa bật ra, cửa mở (thấy cửa), mưa ngoài to lên khi cửa mở,
  - bước chân trên sỏi bùn (camera nhún), công tắc đèn pin "tách" (đèn bật), cửa sập (thấy cửa đóng),
  - máy bán tải nổ không tải phía trước (thấy bán tải đèn pha bật), xe của tôi nổ không tải bên phải.
Thoại: TÔI "That's Cole's unit. Lights off." (C14b.mp3).
Nền đầu clip = đúng nền cuối C13–C14 (cùng công thức với scripts/mile14_c09_assets.py, nhân hệ số mix out/mile14/c13/gain.json);
nền cuối clip = đúng nền đầu C15 (scripts/mile14_c15_assets.py, mức tuyệt đối).
Đầu ra: out/mile14/c14b/mix.wav, subs.ass
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c14b"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c09-c16"))
src = (ROOT / "src/scenes/mile14/Lot.tsx").read_text(encoding="utf-8")
D = float(re.search(r"ARRIVE_DURATION_S\s*=\s*([\d.]+)", src).group(1))
block = src[src.index("export const ATL = {"):]
block = block[:block.index("\n};")]
A = {k: float(v) for k, v in re.findall(r"(a\w+):\s*([\d.]+)\s*,", block)}
ME = json.loads(re.search(r"\bme:\s*(\[[^\]]*\])", block).group(1))
STEPS = json.loads(re.search(r"steps:\s*(\[[^\]]*\])", block).group(1))
gpath = ROOT / "out/mile14/c13/gain.json"
G13 = json.loads(gpath.read_text())["gain"] if gpath.exists() else 1.0
if not gpath.exists():
    print("! chưa có out/mile14/c13/gain.json (chạy lại mile14_c09_assets.py --part2) → tạm dùng hệ số 1")

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(14)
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


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").copy()


# ---------------- thoại
xv = load(VOICE_DIR / "C14b.mp3")
xv = xv / (np.abs(xv).max() + 1e-9) * 0.85
speech = np.zeros(N, bool)
speech[int(ME[0] * SR):int((ME[0] + len(xv) / SR) * SR)] = True

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def wiper():
    n = int(2 * WIPE_UP * SR); k = np.arange(n) / SR
    motor = (0.5 * np.sin(2 * np.pi * 95 * k) + 0.3 * np.sin(2 * np.pi * 190 * k)) * 0.35
    squeak = bandnoise(n, 900, 3500) * (0.4 + 0.6 * np.abs(np.sin(np.pi * k / WIPE_UP)))
    w = (motor + 0.6 * squeak) * env(n, 0.04, 0.05)
    for tc in (WIPE_UP, 2 * WIPE_UP - 0.02):
        i = int(tc * SR); kk = np.arange(min(1500, n - i))
        w[i:i + len(kk)] += 0.9 * np.sin(2 * np.pi * 160 * kk / SR) * np.exp(-kk / 220)
    return w


def clunk(f1=420, f2=1130, low=70, sec=0.25):
    k = np.arange(int(sec * SR)) / SR
    x = (0.6 * np.sin(2 * np.pi * f1 * k) + 0.4 * np.sin(2 * np.pi * f2 * k)) * np.exp(-k * 38) + 0.5 * bandnoise(len(k), 1800, 6000) * np.exp(-k * 120)
    return x + 0.5 * np.sin(2 * np.pi * low * k) * np.exp(-k * 25)


def click(sec=0.03, lo=2000, hi=8000, dec=300):
    k = np.arange(int(sec * SR)) / SR
    return bandnoise(len(k), lo, hi) * np.exp(-k * dec)


def step():
    """ủng đạp sỏi ướt (cùng công thức với C15)"""
    n = int(0.16 * SR); k = np.arange(n) / SR
    thud = 0.8 * np.sin(2 * np.pi * 85 * k) * np.exp(-k * 40)
    crunch = bandnoise(n, 1200, 6000) * np.exp(-k * 28) * (0.6 + 0.4 * np.abs(bandnoise(n, 20, 120)))
    splash = bandnoise(n, 2500, 9000) * np.exp(-k * 50) * 0.4
    return thud + 0.7 * crunch + splash


# ---------------- hiệu ứng (đều nằm ngoài câu thoại)
add("wiper", A["aWipe"], wiper(), 0.22)
add("gear-P", A["aGearB"], clunk(), 0.2, pan=0.2)
add("holster-snap", A["aBeltA"] + 0.12, click(0.05, 1500, 6000, 120), 0.18, pan=0.5)          # nút bấm bao đèn
k = np.arange(int(0.3 * SR)) / SR
add("flash-draw", A["aBeltA"] + 0.2, bandnoise(len(k), 600, 4000) * np.exp(-k * 9) * env(len(k), 0.05, 0.1), 0.06, pan=0.5)  # đèn trượt khỏi bao
add("latch", A["aPull"], clunk(900, 2300, 110, 0.15), 0.16, pan=-0.5)                               # lẫy cửa trong
k = np.arange(int(0.2 * SR)) / SR
add("seal", A["aPull"] + 0.08, bandnoise(len(k), 200, 1500) * np.exp(-k * 20), 0.08, pan=-0.6)    # gioăng cửa bật ra
for i, ts in enumerate(STEPS):
    add("step", ts - 0.01, step(), 0.42, pan=-0.25 if i % 2 == 0 else 0.25)
add("flash-on", A["aFlashOn"] - 0.01, click(), 0.35, pan=0.4)
k = np.arange(int(0.45 * SR)) / SR
slam = 0.9 * np.sin(2 * np.pi * 62 * k) * np.exp(-k * 14) + 0.5 * bandnoise(len(k), 80, 900) * np.exp(-k * 22) + 0.35 * clunk(700, 1900, 90, 0.45)
add("door-slam", A["aSlam"], slam, 0.32, pan=0.35)

# ---------------- tốc độ, máy, lốp (cùng công thức với Drive.tsx arrSpeed / mile14_c09_assets.py)
v = 9 - 4.5 * smooth(t, 0.15, 1.2) - 0.7 * smooth(t, 2.6, 3.2) - 3.8 * smooth(t, 3.9, 5.7)
v = np.clip(v, 0, None)
idle = smooth(t, A["aStop"] - 0.3, A["aStop"] + 0.2)
f = (38 + 3.2 * v) * (1 - idle) + 31.0 * idle
ph = 2 * np.pi * np.cumsum(f) / SR
eng_in = 0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph + 0.3) + 0.15 * np.sin(3 * ph)
eng_in = eng_in * 0.5 + 0.5 * bandnoise(N, 40, 220) * 0.6
tires = bandnoise(N, 150, 1800) * (0.15 + 0.85 * (v / 13)) * (v > 0.05)
dirt = smooth(t, 1.0, 1.8)  # bánh rời mặt nhựa đường hạt 9 → đường đất rừng (xóc, sỏi nhiều hơn)
gravel = np.zeros(N)
for _ in range(int(D * 90)):
    i = rng.integers(0, N - 600); kk = np.arange(600)
    gravel[i:i + 600] += rng.uniform(0.1, 0.4) * (v[i] / 13) * (1 + 0.8 * dirt[i]) * bandnoise(600, 1500, 6000) * np.exp(-kk / 90)
rain_in = 0.1 * bandnoise(N, 1200, 7000)
for _ in range(int(D * 120)):
    i = rng.integers(0, N - 800); kk = np.arange(800)
    rain_in[i:i + 800] += rng.uniform(0.1, 0.45) * np.sin(2 * np.pi * rng.uniform(1800, 4500) * kk / SR) * np.exp(-kk / rng.uniform(50, 120))
bed_in = 0.09 * eng_in + 0.05 * tires + 0.05 * gravel + 0.07 * rain_in

# ---------------- nền ngoài xe = nền đầu C15: máy bán tải phía trước + mưa ngoài trời; thêm máy xe của tôi nổ không tải bên phải
pt = 2 * np.pi * 31 * t
eng_truck = (0.5 * np.sin(pt) + 0.3 * np.sin(2 * pt) + 0.2 * np.sin(3.02 * pt)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t)) + 0.4 * bandnoise(N, 40, 300)
rain_out = 0.12 * bandnoise(N, 900, 8000)
for _ in range(int(D * 260)):
    i = rng.integers(0, N - 500); kk = np.arange(500)
    rain_out[i:i + 500] += rng.uniform(0.05, 0.25) * bandnoise(500, 2000, 7000) * np.exp(-kk / 70)
mycar = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.12 * np.sin(2 * np.pi * 6.3 * t)) + 0.35 * bandnoise(N, 40, 260)
bed_out = 0.05 * eng_truck + 0.08 * rain_out + 0.04 * mycar

# trong → ngoài: cửa hé (tiếng mưa + máy bán tải lọt vào) rồi bước hẳn ra ngoài
door = smooth(t, A["aPull"], A["aOpenB"])
out = smooth(t, A["aOutA"] + 0.3, A["aStand"])
k_out = np.clip(0.35 * door + 0.65 * out, 0, 1) * (1 - 0.0 * t)
muff = lowpass(bed_out, 700)
bed_in_mix = G13 * bed_in + 0.5 * door * (1 - out) * muff  # trong xe, cửa mở: nghe ngoài bị cửa che bớt
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = ((1 - k_out) * bed_in_mix + k_out * bed_out) * (1 - 0.5 * duck)
L_ += bed
R_ += bed * 0.97

bad = [f"{kd} {a:.2f}–{b:.2f}" for kd, a, b in placed if speech[int(a * SR):int(b * SR)].any() or a < 0 or a > D]
if bad:
    raise SystemExit("SFX check failed (đè lên thoại / ngoài clip): " + ", ".join(bad))

mix = np.stack([L_, R_], 1)
i0 = int(ME[0] * SR); n = min(len(xv), N - i0)
mix[i0:i0 + n, 0] += xv[:n] * 0.8; mix[i0:i0 + n, 1] += xv[:n] * 0.8
pk = np.abs(mix).max()
if pk > 0.98:
    print(f"! đỉnh {pk:.2f} > 0,98 → hạ mức (nền đầu/cuối clip sẽ lệch nhẹ)")
    mix *= 0.98 / pk
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(OUT / "mix.wav")], input=pcm.tobytes(), check=True)


def ass_time(x):
    return f"0:{int(x // 60):02d}:{x % 60:05.2f}"


xa = np.abs(xv); w = int(0.02 * SR)
lv = np.sqrt(np.convolve(xa ** 2, np.ones(w) / w, "same"))
on = np.nonzero(lv > lv.max() * 0.08)[0]
sa, sb = ME[0] + on[0] / SR, ME[0] + on[-1] / SR
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Line,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2.2,1,2,260,260,62,1",
       "Style: Clock,DejaVu Sans Mono,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2,0,7,60,60,40,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
       f"Dialogue: 0,{ass_time(sa)},{ass_time(sb + 0.12)},Line,,0,0,0,,{{\\c&H7AD29F&\\fs28}}Me{{\\c&HFFFFFF&\\fs34}}  That's Cole's unit. Lights off.",
       f"Dialogue: 0,{ass_time(A['aClockA'])},{ass_time(A['aClockB'])},Clock,,0,0,0,,{{\\fad(200,300)}}2:18 AM"]
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · {len(placed)} hiệu ứng + máy/lốp/mưa · hệ số nền C13 {G13:.3f} · đỉnh {pk:.2f} · thoại {sa:.2f}–{sb:.2f}")
