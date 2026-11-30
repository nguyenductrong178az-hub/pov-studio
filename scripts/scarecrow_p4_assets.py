#!/usr/bin/env python3
"""Ghost Scarecrow tập 1, Phần 4 (G11–G15): xe thứ hai dừng rồi bỏ chạy, bù nhìn sang sát mương, đớp thiêu thân, 11:47 PM.

Hình: src/scenes/scarecrow/Stop.tsx (khối STL = thời điểm, JSON).
Giọng: VOICE_DIR (mặc định out/audio/scarecrow-p2): 01-dad, 03-dad (BỐ, Richard, lọc như loa điện thoại áp tai phải), 02/04-me (nói thành tiếng), 05/06-me (V.O.).
Nguồn nhìn thấy: xe buýt (máy dầu nhỏ dần + xì phanh hơi) · bước chạy trên lề sỏi · thở dốc của chính TÔI ·
đèn natri rè rè (cột đèn trong khung) · một bước tới cột trạm · ngón tay gõ tấm nhựa bảng giờ ·
áo khoác gió sột soạt khi rút điện thoại · ngón cái chạm màn hình · tiếng chờ máy (ringback) trong loa điện thoại áp tai.
  python3 scripts/scarecrow_p4_assets.py → out/scarecrow/p2/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/scarecrow/p4"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/scarecrow-p4")))
src = (ROOT / "src/scenes/scarecrow/Stop.tsx").read_text(encoding="utf-8")
STL = json.loads(re.search(r"export const STL4 = (\{.*?\});", src, re.S).group(1))
D = STL["dur"]
LINES = [("01-me.mp3", "ME", STL["line1"], "The head... it's following the light."),
         ("02-me.mp3", "ME", STL["line2"], "Dad?"),
         ("03-me.mp3", "ME", STL["line3"], "That's not Dad's car..."),
         ("04-me.mp3", "ME", STL["line4"], "It's not looking at me. It wants the light. ...And I'm sitting right under it.")]
VO = {"01-me.mp3", "03-me.mp3", "04-me.mp3"}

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


def phone_eq(x):
    """loa điện thoại áp tai: dải 300–3400 Hz + hơi méo"""
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    f[(fr < 300) | (fr > 3400)] = 0
    y = np.fft.irfft(f, len(x))
    return np.tanh(y * 2.2) / np.tanh(2.2)


voices = []
speech = np.zeros(N, bool)
for fn, who, t0, text in LINES:
    x = load(VOICE_DIR / fn)
    if who == "DAD":
        x = phone_eq(x)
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


def creak(dur=0.45):
    """ghế gỗ kẽo kẹt: tiếng rít dao động tần số thấp + cú chạm"""
    n = int(dur * SR); k = np.arange(n) / SR
    f0 = 180 + 60 * np.sin(2 * np.pi * 3 * k)
    y = np.sin(2 * np.pi * np.cumsum(f0) / SR) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 23 * k))) * np.sin(np.pi * k / dur) * 0.5
    y += bandnoise(n, 80, 400) * env(n, 0.002, 0.06)
    return y


def concrete_step():
    n = int(0.18 * SR)
    return bandnoise(n, 100, 2500) * env(n, 0.002, 0.03) + 0.3 * bandnoise(n, 2500, 7000) * env(n, 0.001, 0.012)


S = STL
# xe (cùng công thức Stop.tsx carS4/carAt3): khoảng cách tới TÔI + lệch trái/phải
CX, CY, CR, A0 = 58.0, -0.2, 25.1, 1.2


def car_s(tt):
    if tt < S["arcEnd"]:
        return -12 + 14 * tt
    if tt < S["stop"]:
        u = tt - S["arcEnd"]
        return 30 + 14 * u - (7 / 6) * u * u
    if tt < S["go"]:
        return 72.0
    return 72 + 6 * (tt - S["go"]) ** 2


def car_xy(tt):
    s = car_s(tt); arc = CR * A0
    if s < arc:
        a = A0 - s / CR
        return CX + CR * np.sin(a), CY + CR * np.cos(a)
    return CX - (s - arc), CY + CR


tt = np.arange(0, D, 0.01)
xy = np.array([car_xy(x) for x in tt])
spd = np.abs(np.gradient(np.array([car_s(x) for x in tt]), 0.01))
dist = np.hypot(xy[:, 0] - 30.3, xy[:, 1] - 16.2)
pan_c = np.clip((xy[:, 0] - 30.3) / np.maximum(dist, 1), -1, 1) * 0.6
gain_c = np.interp(t, tt, 1.0 / (1 + (dist / 9.0) ** 1.6)) * np.interp(t, tt, np.clip(tt / 1.2, 0, 1)) * np.interp(t, tt, (tt < 19).astype(float))
pan_t = np.interp(t, tt, pan_c)
rpm = np.interp(t, tt, 14 + 1.3 * spd + 30 * ((tt > S["go"]) & (tt < S["go"] + 2.0)))  # không tải ~14 Hz, rồ ga khi bỏ chạy
ph = 2 * np.pi * np.cumsum(rpm) / SR
eng = 0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph) + 0.5 * bandnoise(N, 60, 900)
tyre = bandnoise(N, 400, 4000) * 0.5 * np.interp(t, tt, np.clip(spd / 14, 0, 1))
car = (eng + tyre) * gain_c * 0.5
# phanh rít khi xe tấp vào (trước câu "Dad?")
n = int(1.2 * SR); k = np.arange(n) / SR
squeal = np.sin(2 * np.pi * (2400 + 300 * np.sin(2 * np.pi * 7 * k)) * k) * np.sin(np.pi * k / 1.2) ** 2 * 0.25 + bandnoise(n, 300, 2500) * np.sin(np.pi * k / 1.2) * 0.4
add("brake", S["stop"] - 1.35, squeal, 0.12, pan=-0.45)
add("rustle", S["standA"] - 0.05, rustle(0.6), 0.12, pan=0.1)
# rồ ga, bánh xe xé sỏi
n = int(0.45 * SR)
add("gravel", S["go"] - 0.02, bandnoise(n, 1500, 9000) * env(n, 0.01, 0.15) * 0.8, 0.3, pan=-0.6)
# ngồi phịch xuống ghế
add("creak", S["sitB"] - 0.08, creak(), 0.3)
# tim đập của chính TÔI (khớp nhún máy quay: đỉnh sin(t·2π·1.9)), từ lúc thấy nó sát mương tới khi ngước lên đèn
def thump(f=55):
    n = int(0.14 * SR); k = np.arange(n) / SR
    return np.sin(2 * np.pi * f * k) * np.exp(-k / 0.035)
kb = 0
while True:
    tb = (0.25 + kb) / 1.9; kb += 1
    if tb < S["ditchB"]:
        continue
    if tb > S["upA"] - 0.3:
        break
    add("heart", tb - 0.02, thump(), 0.55)
    add("heart", tb + 0.16, thump(48) * 0.7, 0.45)
# cú đớp: tiếng "tách" khô
add("snap", S["snap"], tap() * 1.0, 0.3, pan=0.2)

hum = (0.6 * np.sin(2 * np.pi * 120 * t) + 0.3 * np.sin(2 * np.pi * 240 * t) + 0.15 * bandnoise(N, 2000, 6000)) * 0.019
wind = 0.02 * bandnoise(N, 200, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t))
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (hum + wind) * (1 - 0.45 * duck)
carb = car * (1 - 0.6 * duck)
L_ += bed * 0.95 + carb * (1 - np.clip(pan_t, 0, 1)); R_ += bed + carb * (1 + np.clip(pan_t, -1, 0))

bad = [f"{k} {a:.2f}–{b:.2f}" for k, a, b in placed if speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed (đè lên thoại): " + ", ".join(bad))
for (x0, _, a0, _), (_, _, a1, _) in zip(voices, voices[1:]):
    if a1 < a0 + len(x0) / SR + 0.3 - 1e-6:
        raise SystemExit(f"câu ở {a1:.2f} bắt đầu sớm hơn 0,3 s sau file trước (hết {a0 + len(x0) / SR:.2f})")

mix = np.stack([L_, R_], 1)
for x, who, t0, _ in voices:
    i0 = int(t0 * SR); n = min(len(x), N - i0)
    gl, gr = (0.35, 0.75) if who == "DAD" else (0.8, 0.8)
    mix[i0:i0 + n, 0] += x[:n] * gl; mix[i0:i0 + n, 1] += x[:n] * gr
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
    fn = LINES[i][0]
    body = f"{{\\i1}}{text}{{\\i0}}" if fn in VO else text  # V.O. (thì thầm trong đầu) in nghiêng
    name, col = ("Dad", "&H5AB4E8&") if who == "DAD" else ("Me", "&H7AD29F&")
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb)},Line,,0,0,0,,{{\\c{col}\\fs28}}{name}{{\\c&HFFFFFF&\\fs34}}  {body}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng · đỉnh {pk:.2f}")
