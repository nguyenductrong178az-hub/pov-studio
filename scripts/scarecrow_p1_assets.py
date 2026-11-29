#!/usr/bin/env python3
"""Ghost Scarecrow tập 1, Phần 1 (G01–G04): lỡ xe buýt cuối ở trạm Route 47, 11:41 PM, đêm khô lạnh.

Hình: src/scenes/scarecrow/Stop.tsx (khối STL = thời điểm, JSON).
Giọng: VOICE_DIR (mặc định out/audio/scarecrow-p1): 01-me … 04-me (TÔI, Brayden).
Nguồn nhìn thấy: xe buýt (máy dầu nhỏ dần + xì phanh hơi) · bước chạy trên lề sỏi · thở dốc của chính TÔI ·
đèn natri rè rè (cột đèn trong khung) · một bước tới cột trạm · ngón tay gõ tấm nhựa bảng giờ ·
áo khoác gió sột soạt khi rút điện thoại · ngón cái chạm màn hình · tiếng chờ máy (ringback) trong loa điện thoại áp tai.
  python3 scripts/scarecrow_p1_assets.py → out/scarecrow/p1/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/scarecrow/p1"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/scarecrow-p1")))
src = (ROOT / "src/scenes/scarecrow/Stop.tsx").read_text(encoding="utf-8")
STL = json.loads(re.search(r"export const STL = (\{.*?\});", src, re.S).group(1))
D = STL["dur"]
LINES = [("01-me.mp3", "ME", STL["line1"], "Wait! Wait! No, no, no..."),
         ("02-me.mp3", "ME", STL["line2"], "Last bus. Gone."),
         ("03-me.mp3", "ME", STL["line3"], "Next one's at five-twelve. Seven miles to town. Through the woods."),
         ("04-me.mp3", "ME", STL["line4"], "He's gonna kill me.")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(47)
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
    if n <= 0:
        return
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def env(n, a, d):
    k = np.arange(n) / SR
    return np.minimum(1, k / a) * np.exp(-k / d)


def gravel_step(run=True):
    """bước trên lề sỏi khô: lạo xạo nhiều hạt nhỏ + tiếng đế giày trầm"""
    n = int(0.22 * SR)
    y = bandnoise(n, 1500, 9000) * env(n, 0.004, 0.05) * 0.6
    for _ in range(14 if run else 9):
        i = rng.integers(0, int(0.12 * SR)); m = 240
        y[i:i + m] += rng.uniform(0.2, 0.6) * bandnoise(m, 2500, 9000) * np.exp(-np.arange(m) / 40)
    y += bandnoise(n, 60, 300) * env(n, 0.002, 0.03) * (0.8 if run else 0.5)
    return y


def tap():
    n = int(0.06 * SR)
    return bandnoise(n, 900, 5000) * env(n, 0.001, 0.008)


def rustle(dur=0.7):
    n = int(dur * SR); k = np.arange(n) / SR
    e = np.sin(np.pi * k / dur) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * k) ** 2)
    return bandnoise(n, 1800, 9000) * e


def pant(dur):
    """thở dốc sau khi chạy: hít/thở ra ~1,6 Hz, nhỏ dần"""
    n = int(dur * SR); k = np.arange(n) / SR
    cyc = np.abs(np.sin(np.pi * 1.6 * k)) ** 2
    return bandnoise(n, 300, 3500) * cyc * np.exp(-k / (dur * 0.55))


# 1. bước chạy (2,6 bước/s, chậm dần tới khi dừng ở STL.stop), máy quay nhún cùng nhịp (Stop.tsx: ph = t·2π·2.6)
steps = [s for s in np.arange(0.12, STL["stop"] - 0.1, 1 / 2.6)]
for i, s in enumerate(steps):
    add("step", s, gravel_step(), 0.42 if i < len(steps) - 2 else 0.3, pan=0.15 if i % 2 else -0.15)
add("step", STL["stop"] - 0.12, gravel_step(False), 0.28)
add("step", STL["stepA"] + 0.35, gravel_step(False), 0.25)
# 2. thở dốc (chính TÔI), chỉ trong khoảng lặng giữa câu 1 và câu 2
gap = (STL["line1"] + len(voices[0][0]) / SR + 0.05, STL["line2"] - 0.05)
if gap[1] - gap[0] > 0.3:
    add("pant", gap[0], pant(gap[1] - gap[0]), 0.1)
# 3. ngón tay gõ bảng giờ, áo khoác sột soạt khi rút điện thoại, ngón cái chạm CALL
add("tap", STL["tap"], tap(), 0.25, pan=-0.1)
add("rustle", STL["phoneA"] - 0.05, rustle(0.75), 0.12, pan=0.3)
add("tap", STL["dial"], tap() * 0.5, 0.15, pan=0.2)
# 4. tiếng chờ máy (ringback Mỹ 440 + 480 Hz, 2 s) trong loa điện thoại áp tai phải → lọc như loa nhỏ
rb_n = int(min(2.0, D - STL["ring"] - 0.05) * SR); k = np.arange(rb_n) / SR
rb = (np.sin(2 * np.pi * 440 * k) + np.sin(2 * np.pi * 480 * k)) * np.minimum(1, k / 0.02) * np.minimum(1, (rb_n / SR - k) / 0.02)
add("ring", STL["ring"], rb * 0.5 + 0.02 * bandnoise(rb_n, 300, 3400), 0.18, pan=0.5)

# nền: máy dầu xe buýt (trước mặt, nhỏ dần rồi tắt khi khuất khúc cua ~4,5 s) + đèn natri rè 120 Hz rất khẽ + gió nhẹ qua cỏ khô
ph = 2 * np.pi * 38 * t
bus = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.1 * ph)) + 0.5 * bandnoise(N, 40, 400)
bus *= 0.2 * np.exp(-t / 1.8) * (1 - np.clip((t - 3.5) / 1.5, 0, 1))
hiss = np.zeros(N); i0 = int(0.25 * SR); m = int(0.5 * SR)
hiss[i0:i0 + m] = bandnoise(m, 2500, 9000) * np.exp(-np.arange(m) / (0.18 * SR)) * 0.08  # xì phanh hơi khi xe nhả phanh rời bến
hum = (0.6 * np.sin(2 * np.pi * 120 * t) + 0.3 * np.sin(2 * np.pi * 240 * t) + 0.15 * bandnoise(N, 2000, 6000)) * 0.012
hum *= np.clip((t - 2.0) / 1.5, 0, 1)  # tới gần cột đèn mới nghe
wind = 0.02 * bandnoise(N, 200, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t))
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (bus + hiss + hum + wind) * (1 - 0.45 * duck)
L_ += bed * 0.95; R_ += bed

bad = [f"{k} {a:.2f}–{b:.2f}" for k, a, b in placed if speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed (đè lên thoại): " + ", ".join(bad))
for (x0, _, a0, _), (_, _, a1, _) in zip(voices, voices[1:]):
    if a1 < a0 + len(x0) / SR + 0.3 - 1e-6:
        raise SystemExit(f"câu ở {a1:.2f} bắt đầu sớm hơn 0,3 s sau file trước (hết {a0 + len(x0) / SR:.2f})")

mix = np.stack([L_, R_], 1)
for x, who, t0, _ in voices:
    i0 = int(t0 * SR); n = min(len(x), N - i0)
    mix[i0:i0 + n, 0] += x[:n] * 0.8; mix[i0:i0 + n, 1] += x[:n] * 0.8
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
for i, (x, who, t0, text) in enumerate(voices):
    w = int(0.02 * SR)
    lv = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, "same"))
    on = np.nonzero(lv > lv.max() * 0.08)[0]
    sa, sb = t0 + on[0] / SR, min(D, t0 + on[-1] / SR + 0.12)
    spans.append((who, round(sa, 2), round(sb - 0.12, 2)))
    body = text if i == 0 else f"{{\\i1}}{text}{{\\i0}}"  # V.O. (thì thầm trong đầu) in nghiêng
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb)},Line,,0,0,0,,{{\\c&H7AD29F&\\fs28}}Me{{\\c&HFFFFFF&\\fs34}}  {body}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng · đỉnh {pk:.2f}")
