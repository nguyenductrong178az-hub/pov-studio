#!/usr/bin/env python3
"""Mile 14 tập 1, C22–C25 (cuốn sổ ở ghế phụ): lùi ra, mở cửa ghế phụ, cúi vào rút sổ dưới tay áo khoác, mở bìa, lật 3 trang, trang cuối.

Hình: Lot.tsx (chế độ arrive, nối liền C21). Thời điểm: khối NB trong src/scenes/mile14/Lot.tsx (JSON).
Giọng: /mnt/project-files/mile14/audio/c22-c46 (01-me, 02-me, 03-cole, 04-me).
Nguồn nhìn thấy: máy bán tải nổ (ngay trước mặt), xe tôi nổ không tải (xa phía sau), mưa, bước chân trên sỏi ướt,
tay nắm cửa bật chốt + cửa mở (gioăng cao su bung, bản lề kẽo kẹt nhẹ),
vải áo khoác sột soạt khi rút sổ, bìa sổ mở, 3 lần lật trang, nước nhỏ giọt từ tay áo xuống thảm.
Nền đầu clip = nền cuối C20–C21 (mile14_c17_assets.py --c20).
  python3 scripts/mile14_c22_assets.py → out/mile14/c22/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c22"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c22-c46"))
src = (ROOT / "src/scenes/mile14/Lot.tsx").read_text(encoding="utf-8")
NB = json.loads(re.search(r"export const NB = (\{.*?\});", src).group(1))
D = NB["dur"]
LINES = [("01-me.mp3", "ME", NB["line1"], "Notebook. Last page."),
         ("02-me.mp3", "ME", NB["line2"], "“Two-fifteen. Call the night detective.”"),
         ("03-cole.mp3", "COLE", NB["line3"], "That's you."),
         ("04-me.mp3", "ME", NB["line4"], "Mile twelve. Crossed out twice.")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(22)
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
    lv = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, "same")); on = np.nonzero(lv > lv.max() * 0.05)[0]
    speech[max(0, int((t0 + on[0] / SR - 0.05) * SR)):min(N, int((t0 + on[-1] / SR + 0.05) * SR))] = True

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def plip(f0=900):
    n = int(0.09 * SR); k = np.arange(n) / SR
    f = f0 * (1 + 1.4 * np.exp(-k * 60))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-k * 55)


def flip(dur=0.16):
    """lật một trang giấy: tiếng phựt + sột soạt giấy"""
    n = int(dur * SR); k = np.arange(n) / SR
    env = np.exp(-((k - dur * 0.45) / (dur * 0.22)) ** 2)
    return bandnoise(n, 1800, 9000) * env * (0.6 + 0.4 * np.abs(bandnoise(n, 30, 200)))


def step():
    """ủng đạp sỏi ướt (cùng công thức C15/C17)"""
    n = int(0.16 * SR); k = np.arange(n) / SR
    thud = 0.8 * np.sin(2 * np.pi * 85 * k) * np.exp(-k * 40)
    crunch = bandnoise(n, 1200, 6000) * np.exp(-k * 28) * (0.6 + 0.4 * np.abs(bandnoise(n, 20, 120)))
    splash = bandnoise(n, 2500, 9000) * np.exp(-k * 50) * 0.4
    return thud + 0.7 * crunch + splash


def latch():
    """lẫy tay nắm bật + chốt cửa nhả: hai tiếng cạch kim loại"""
    n = int(0.12 * SR); k = np.arange(n) / SR
    c1 = bandnoise(n, 2000, 9000) * np.exp(-k * 160) + 0.5 * np.sin(2 * np.pi * 1900 * k) * np.exp(-k * 120)
    c2 = np.zeros(n); j = int(0.045 * SR)
    c2[j:] = (0.9 * np.sin(2 * np.pi * 420 * k[:n - j]) * np.exp(-k[:n - j] * 70) + 0.6 * bandnoise(n - j, 300, 3000) * np.exp(-k[:n - j] * 90))
    return c1 + c2


def door_open(dur=0.8):
    """cửa mở: gioăng cao su bung (pop trầm) + bản lề rít nhẹ, đi chậm dần"""
    n = int(dur * SR); k = np.arange(n) / SR
    pop = 0.8 * np.sin(2 * np.pi * 70 * k) * np.exp(-k * 18) + 0.3 * bandnoise(n, 80, 600) * np.exp(-k * 25)
    f = 620 - 180 * k / dur
    creak = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.abs(bandnoise(n, 15, 60))) * np.sin(np.pi * k / dur) ** 2 * 0.12
    return pop + creak


def rustle(dur=0.35):
    """vải bạt ướt sột soạt khi rút sổ dưới tay áo"""
    n = int(dur * SR); k = np.arange(n) / SR
    env = np.sin(np.pi * k / dur) ** 2
    return bandnoise(n, 600, 5000) * env * (0.5 + 0.5 * np.abs(bandnoise(n, 8, 40)))


for i, st in enumerate(NB["steps"]):
    add("step", st - 0.01, step(), 0.38, pan=-0.2 if i % 2 else 0.2)
add("latch", NB["latch"] - 0.005, latch(), 0.3, pan=-0.15)
add("door", NB["dooropen"], door_open(), 0.5, pan=-0.1)
add("rustle", NB["rustle"] - 0.3, rustle(), 0.18, pan=-0.1)
add("cover", NB["open"][0] + 0.05, flip(0.22), 0.22)
for f in NB["flips"]:
    add("flip", f + 0.06, flip(), 0.2)
# nước từ tay áo nhỏ xuống thảm (chỉ trong khoảng lặng)
for td in np.arange(0.12, D - 0.1, 0.55):
    i0, i1 = int((td - 0.02) * SR), int((td + 0.11) * SR)
    if not speech[i0:i1].any() and not any(a - 0.05 < td < b for k, a, b in placed if k != "drip"):
        add("drip", td, plip(rng.uniform(1100, 1500)), 0.07)

# nền = cuối C20–C21: máy bán tải ngay trước mặt + xe tôi xa phía sau + mưa
ph = 2 * np.pi * 31 * t
engine = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t)) + 0.4 * bandnoise(N, 40, 300)
engine *= 0.135
mph = 2 * np.pi * 31 * (t + 5.0)
mycar = (0.5 * np.sin(mph) + 0.3 * np.sin(2 * mph) + 0.2 * np.sin(3.02 * mph)) * (1 + 0.12 * np.sin(2 * np.pi * 6.3 * (t + 5.0))) + 0.35 * bandnoise(N, 40, 260)
mycar *= 0.016 * 0.8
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
# câu sau phải bắt đầu ≥ 0,3 s sau khi file câu trước kết thúc
for (x0, _, a0, _), (_, _, a1, _) in zip(voices, voices[1:]):
    if a1 < a0 + len(x0) / SR + 0.3 - 1e-6:
        raise SystemExit(f"câu ở {a1:.2f} bắt đầu sớm hơn 0,3 s sau file trước (hết {a0 + len(x0) / SR:.2f})")

mix = np.stack([L_, R_], 1)
for x, who, t0, _ in voices:
    i0 = int(t0 * SR); n = min(len(x), N - i0)
    g = (0.72, 0.88) if who == "COLE" else (0.8, 0.8)  # Cole sát sau lưng, chếch trái
    mix[i0:i0 + n, 0] += x[:n] * g[1]; mix[i0:i0 + n, 1] += x[:n] * g[0]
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
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng · đỉnh {pk:.2f}")
