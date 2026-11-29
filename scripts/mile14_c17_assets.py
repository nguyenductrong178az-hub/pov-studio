#!/usr/bin/env python3
"""Mile 14 tập 1, C17–C19 (Cole sau lưng, nói chuyện) và C20–C21 (vòng đầu bán tải, soi ghế phụ).

Hình dựng trong Lot.tsx (chế độ arrive, nối liền C15), camera talk/cabin của Scene.tsx.
Thời điểm lấy từ src/scenes/mile14/Scene.tsx: TALK_FILES, CABIN_FILES, TALK_DURATION_S, CABIN_DURATION_S, RIPPLE_T.
Giọng: /mnt/project-files/mile14/audio/c17-c21 (01-cole, 02-me, 03-cole, 04-me; COLE = giọng thư viện, ME = Chris).
Nguồn nhìn thấy: máy bán tải nổ (trước mặt), xe tôi nổ không tải (phía sau, đèn pha bật), mưa, bước chân trên sỏi
(camera nhún), vũng nước trên capô gợn (C20), nước nhỏ giọt từ áo khoác xuống thảm (C21).
Nền đầu clip = nền cuối C15 (mile14_c15_assets.py) → không nhảy tiếng ở điểm nối.

  python3 scripts/mile14_c17_assets.py          → out/mile14/c17/{mix.wav,subs.ass}
  python3 scripts/mile14_c17_assets.py --c20    → out/mile14/c20/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
C20 = "--c20" in sys.argv
OUT = ROOT / ("out/mile14/c20" if C20 else "out/mile14/c17")
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c17-c21"))
src = (ROOT / "src/scenes/mile14/Scene.tsx").read_text(encoding="utf-8")
num = lambda name: float(re.search(name + r"\s*=\s*([\d.]+)", src).group(1))
arr = lambda name: json.loads(re.search(name + r"\s*=\s*(\[[^\]]*\])", src).group(1))
D = num("CABIN_DURATION_S") if C20 else num("TALK_DURATION_S")
RIPPLE_T = num("RIPPLE_T")

# (file, người nói, lúc bắt đầu file, chữ phụ đề)
if C20:
    LINES = [("04-me.mp3", "ME", arr("CABIN_FILES")[0], "Passenger seat. Jacket's soaking wet.")]
else:
    f = arr("TALK_FILES")
    LINES = [("01-cole.mp3", "COLE", f[0], "Already looked. It's empty."),
             ("02-me.mp3", "ME", f[1], "Cole! You beat me here."),
             ("03-cole.mp3", "COLE", f[2], "Engine was running when I pulled up.")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(20 if C20 else 17)
t = np.arange(N) / SR


def bandnoise(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(f, n)
    return y / (np.abs(y).max() + 1e-9)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").copy()


voices = []
speech = np.zeros(N, bool)
for fn, who, t0, text in LINES:
    x = load(VOICE_DIR / fn)
    x = x / (np.abs(x).max() + 1e-9) * 0.85
    voices.append((x, who, t0, text))
    # vùng có tiếng thật (bỏ khoảng lặng đầu/cuối file) + 0,05 s mỗi bên
    lv = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, "same")); on = np.nonzero(lv > lv.max() * 0.05)[0]
    speech[max(0, int((t0 + on[0] / SR - 0.05) * SR)):min(N, int((t0 + on[-1] / SR + 0.05) * SR))] = True

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def step():
    """ủng đạp sỏi ướt (cùng công thức C15)"""
    n = int(0.16 * SR); k = np.arange(n) / SR
    thud = 0.8 * np.sin(2 * np.pi * 85 * k) * np.exp(-k * 40)
    crunch = bandnoise(n, 1200, 6000) * np.exp(-k * 28) * (0.6 + 0.4 * np.abs(bandnoise(n, 20, 120)))
    splash = bandnoise(n, 2500, 9000) * np.exp(-k * 50) * 0.4
    return thud + 0.7 * crunch + splash


def plip(f0=900):
    """giọt nước nhỏ xuống vũng / thảm"""
    n = int(0.09 * SR); k = np.arange(n) / SR
    f = f0 * (1 + 1.4 * np.exp(-k * 60))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * 55)


if C20:
    # 6 bước vòng đầu xe (Scene.tsx cabinCam: pha 6π trong 0,15–2,8 s → chạm đất ở mỗi bội số π)
    for k in range(1, 7):
        add("step", 0.15 + k * 2.65 / 6 - 0.01, step(), 0.4, pan=-0.25 if k % 2 else 0.25)
    # C20: vũng nước trên capô gợn một vòng (chỉ người xem kịp thấy) → một tiếng lóc bóc rất nhỏ
    add("ripple", RIPPLE_T - 0.01, plip(520), 0.07)
    # C21: nước từ áo khoác nhỏ xuống thảm (khoảng lặng trước câu thoại và sau câu)
    end_v = LINES[0][2] + len(voices[0][0]) / SR
    for td in [3.32, 3.5] + [x for x in np.arange(end_v + 0.3, D - 0.1, 0.33)]:
        add("drip", td, plip(rng.uniform(1100, 1500)), 0.09)
else:
    # C18: lùi nửa bước khi giật mình (Scene.tsx camAt C17: back 3,45–4,0) → một bước trên sỏi, trước câu "Cole!"
    add("step", 3.58, step(), 0.36, pan=0.2)

# nền: máy bán tải (trước mặt) + xe tôi nổ không tải (phía sau) + mưa — mức cuối C15
ph = 2 * np.pi * 31 * t
engine = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t)) + 0.4 * bandnoise(N, 40, 300)
engine *= 0.1 + (0.035 * np.clip((t - 0.15) / 2.65, 0, 1) if C20 else 0)  # C20: đi tới sát đầu xe đang nổ
mph = 2 * np.pi * 31 * (t + 5.0)
mycar = (0.5 * np.sin(mph) + 0.3 * np.sin(2 * mph) + 0.2 * np.sin(3.02 * mph)) * (1 + 0.12 * np.sin(2 * np.pi * 6.3 * (t + 5.0))) + 0.35 * bandnoise(N, 40, 260)
mycar *= 0.016 * (0.8 if C20 else 1.0)
rain = 0.12 * bandnoise(N, 900, 8000)
for _ in range(int(D * 260)):
    i = rng.integers(0, N - 500); k = np.arange(500)
    rain[i:i + 500] += rng.uniform(0.05, 0.25) * bandnoise(500, 2000, 7000) * np.exp(-k / 70)
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (engine + 0.08 * rain + mycar) * (1 - 0.5 * duck)
L_ += bed; R_ += bed

bad = [f"{k} {a:.2f}–{b:.2f}" for k, a, b in placed if speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed (đè lên thoại): " + ", ".join(bad))

mix = np.stack([L_, R_], 1)
for x, who, t0, _ in voices:
    i0 = int(t0 * SR); n = min(len(x), N - i0)
    pan = (0.85, 0.75) if who == "COLE" and not C20 else (0.8, 0.8)  # Cole đứng chếch phải sau lưng
    mix[i0:i0 + n, 0] += x[:n] * pan[1]; mix[i0:i0 + n, 1] += x[:n] * pan[0]
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(OUT / "mix.wav")], input=pcm.tobytes(), check=True)


def ass_time(x):
    return f"0:{int(x // 60):02d}:{x % 60:05.2f}"


ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Line,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2.2,1,2,260,260,62,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
spans = []
for x, who, t0, text in voices:
    xa = np.abs(x); w = int(0.02 * SR)
    lv = np.sqrt(np.convolve(xa ** 2, np.ones(w) / w, "same"))
    on = np.nonzero(lv > lv.max() * 0.08)[0]
    sa, sb = t0 + on[0] / SR, min(D, t0 + on[-1] / SR + 0.12)
    spans.append((who, round(sa, 2), round(sb - 0.12, 2)))
    col, name = ("&H7AC2E8&", "Cole") if who == "COLE" else ("&H7AD29F&", "Me")
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb)},Line,,0,0,0,,{{\\c{col}\\fs28}}{name}{{\\c&HFFFFFF&\\fs34}}  {text}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng + máy/mưa · đỉnh {pk:.2f}")
