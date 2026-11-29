#!/usr/bin/env python3
"""Mile 14 tập 1, C15–C16 (mile 14, 2:18 AM): đi 4 bước tới xe đang nổ máy, dừng, đèn pin rọi vào cabin trống, hét gọi.

Hình C15 nay dựng trong Lot.tsx (chế độ arrive, nối liền C14d), camera vẫn là walkCamAt của Scene.tsx.
Thời điểm lấy từ src/scenes/mile14/Scene.tsx (WALK_LINES, nhịp bước theo camAt: chạm đất ở pha kπ của chu kỳ nhún).
Nguồn nhìn thấy: bước chân trên sỏi ướt (camera nhún theo bước), máy xe nổ đều (xe phía trước, đèn pha bật),
công tắc đèn pin (chùm đèn bật lên), mưa (thấy hạt mưa trong luồng đèn).
Đầu ra: out/mile14/c15/subs.ass, mix.wav
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c15"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c09-c16"))
src = (ROOT / "src/scenes/mile14/Scene.tsx").read_text(encoding="utf-8")
D = float(re.search(r"WALK_DURATION_S\s*=\s*([\d.]+)", src).group(1))
a16 = json.loads(re.search(r"me16:\s*(\[[^\]]*\])", src).group(1))[0]
STEPS = [0.1 + k * 1.9 / 4 for k in (1, 2, 3, 4)]  # chân chạm đất (khớp nhịp nhún của camera)
FLASH_ON = 0.35

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(15)


def bandnoise(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(f, n)
    return y / (np.abs(y).max() + 1e-9)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").copy()


x16 = load(VOICE_DIR / "C16.mp3")
x16 = x16 / (np.abs(x16).max() + 1e-9) * 0.85
speech = np.zeros(N, bool)
speech[int(a16 * SR):int((a16 + len(x16) / SR) * SR)] = True

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def step():
    """ủng đạp sỏi ướt: tiếng trầm + lạo xạo sỏi + nước bắn"""
    n = int(0.16 * SR); k = np.arange(n) / SR
    thud = 0.8 * np.sin(2 * np.pi * 85 * k) * np.exp(-k * 40)
    crunch = bandnoise(n, 1200, 6000) * np.exp(-k * 28) * (0.6 + 0.4 * np.abs(bandnoise(n, 20, 120)))
    splash = bandnoise(n, 2500, 9000) * np.exp(-k * 50) * 0.4
    return thud + 0.7 * crunch + splash


def click():
    n = int(0.03 * SR); k = np.arange(n) / SR
    return bandnoise(n, 2000, 8000) * np.exp(-k * 300)


for i, ts in enumerate(STEPS):
    add("step", ts - 0.01, step(), 0.42, pan=-0.25 if i % 2 == 0 else 0.25)
# đèn pin đã bật ở C14d (Lot.tsx ATL.aFlashOn) → không còn tiếng công tắc ở đây

t = np.arange(N) / SR
# máy xe nổ đều ở phía trước, to dần khi lại gần (khoảng cách 9 m → 4 m)
near = np.clip((t - 0.1) / 1.9, 0, 1)
ph = 2 * np.pi * 31 * t
engine = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t)) + 0.4 * bandnoise(N, 40, 300)
engine *= 0.05 + 0.05 * near
rain = 0.12 * bandnoise(N, 900, 8000)
for _ in range(int(D * 260)):
    i = rng.integers(0, N - 500); k = np.arange(500)
    rain[i:i + 500] += rng.uniform(0.05, 0.25) * bandnoise(500, 2000, 7000) * np.exp(-k / 70)
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
# xe của TÔI nổ không tải ở bên phải phía sau (vừa bước xuống ở C14d), nhỏ dần khi đi xa (cùng công thức nền cuối C14b)
mph = 2 * np.pi * 31 * t
mycar = (0.5 * np.sin(mph) + 0.3 * np.sin(2 * mph) + 0.2 * np.sin(3.02 * mph)) * (1 + 0.12 * np.sin(2 * np.pi * 6.3 * t)) + 0.35 * bandnoise(N, 40, 260)
mycar *= 0.04 * (1 - 0.6 * near)
bed = (engine + 0.08 * rain + mycar) * (1 - 0.5 * duck)
L_ += bed; R_ += bed

bad = [f"{k} {a:.2f}–{b:.2f}" for k, a, b in placed if speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed (đè lên thoại): " + ", ".join(bad))

mix = np.stack([L_, R_], 1)
i0 = int(a16 * SR); n = min(len(x16), N - i0)
mix[i0:i0 + n, 0] += x16[:n] * 0.8; mix[i0:i0 + n, 1] += x16[:n] * 0.8
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(OUT / "mix.wav")], input=pcm.tobytes(), check=True)


def ass_time(x):
    return f"0:{int(x // 60):02d}:{x % 60:05.2f}"


xa = np.abs(x16); w = int(0.02 * SR)
lv = np.sqrt(np.convolve(xa ** 2, np.ones(w) / w, "same"))
on = np.nonzero(lv > lv.max() * 0.08)[0]
sa, sb = a16 + on[0] / SR, a16 + on[-1] / SR
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Line,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2.2,1,2,260,260,62,1",
       "Style: Clock,DejaVu Sans Mono,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2,0,7,60,60,40,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
       f"Dialogue: 0,{ass_time(sa)},{ass_time(sb + 0.12)},Line,,0,0,0,,{{\\c&H7AD29F&\\fs28}}Me{{\\c&HFFFFFF&\\fs34}}  Sheriff's office! Anybody in there?"]
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · C16 · {len(placed)} hiệu ứng + máy xe/mưa")
