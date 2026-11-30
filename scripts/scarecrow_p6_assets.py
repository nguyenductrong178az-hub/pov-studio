#!/usr/bin/env python3
"""Ghost Scarecrow tập 1, Phần 6 (G21–G25): nó vươn tới đèn, ăn bóng đèn, nhai kính trong tối, lê vòng về phía TÔI, 11:56 PM–00:01.

Hình: src/scenes/scarecrow/Stop.tsx (khối STL = thời điểm, JSON).
Giọng: VOICE_DIR (mặc định out/audio/scarecrow-p2): 01-dad, 03-dad (BỐ, Richard, lọc như loa điện thoại áp tai phải), 02/04-me (nói thành tiếng), 05/06-me (V.O.).
Nguồn nhìn thấy: xe buýt (máy dầu nhỏ dần + xì phanh hơi) · bước chạy trên lề sỏi · thở dốc của chính TÔI ·
đèn natri rè rè (cột đèn trong khung) · một bước tới cột trạm · ngón tay gõ tấm nhựa bảng giờ ·
áo khoác gió sột soạt khi rút điện thoại · ngón cái chạm màn hình · tiếng chờ máy (ringback) trong loa điện thoại áp tai.
  python3 scripts/scarecrow_p5_assets.py → out/scarecrow/p2/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/scarecrow/p6"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/scarecrow-p6")))
src = (ROOT / "src/scenes/scarecrow/Stop.tsx").read_text(encoding="utf-8")
STL = json.loads(re.search(r"export const STL6 = (\{.*?\});", src, re.S).group(1))
D = STL["dur"]
TXT = ["It's chewing... glass.", "It's looking for the next light.", "One...", "Two...", "Three..."]
LINES = [(f"{i + 1:02d}-me.mp3", "ME", STL[f"line{i + 1}"], x) for i, x in enumerate(TXT)]
VO = {fn for fn, *_ in LINES}

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(61)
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


def crack(dur=0.25, f=900):
    """răng rắc gỗ/xương khô: chuỗi tiếng tách ngắn"""
    n = int(dur * SR); y = np.zeros(n)
    for _ in range(9):
        i = rng.integers(0, n - 400); m = 360
        y[i:i + m] += rng.uniform(0.4, 1.0) * bandnoise(m, f, 7000) * np.exp(-np.arange(m) / 60)
    return y + 0.4 * bandnoise(n, 70, 400) * env(n, 0.002, 0.05)


def smash():
    """bóng đèn vỡ: rắc (vỏ) rồi choang (kính) + vang ngắn"""
    n = int(0.9 * SR); k = np.arange(n) / SR
    y = 0.9 * bandnoise(n, 2500, 12000) * np.exp(-k / 0.18) + 0.5 * bandnoise(n, 400, 2500) * np.exp(-k / 0.05)
    for fr in (3100, 4700, 6200, 7900):
        y += 0.12 * np.sin(2 * np.pi * fr * k) * np.exp(-k / 0.25)
    return y


def tinkle():
    n = int(0.12 * SR); k = np.arange(n) / SR
    fr = rng.uniform(4000, 9000)
    return np.sin(2 * np.pi * fr * k) * np.exp(-k / 0.03) + 0.3 * bandnoise(n, 3000, 10000) * np.exp(-k / 0.01)


def crunch(dur=0.18):
    """nhai kính: lạo xạo giòn"""
    n = int(dur * SR); y = np.zeros(n)
    for _ in range(12):
        i = rng.integers(0, n - 300); m = 260
        y[i:i + m] += rng.uniform(0.3, 1.0) * bandnoise(m, 2000, 10000) * np.exp(-np.arange(m) / 45)
    return y + 0.3 * bandnoise(n, 150, 900) * env(n, 0.003, 0.05)


# G21: răng rắc mỗi nấc vươn (nguồn: nó, dưới đèn)
for key in ["grow1", "grow2", "grow3", "grow4", "grow5"]:
    add("crack", S[key] + 0.02, crack(0.4, 700), 0.32, pan=0.25)
add("step", S["stepA"] + 0.4, gravel_step(False), 0.12, pan=0.25)
# G22: 1 s im tuyệt đối (9,0–10,0) rồi rắc + choang; mảnh kính rơi lách tách trên mặt đường
add("smash", S["crash"], smash(), 0.75, pan=0.25)
for i in range(9):
    add("tinkle", S["crash"] + 0.55 + i * 0.09 + rng.uniform(0, 0.05), tinkle(), 0.12 * rng.uniform(0.5, 1), pan=0.25)
# G23: nhai kính – chỉ trong khoảng trước và sau câu thoại
for tb in np.arange(S["chewA"] + 0.1, S["line1"] - 0.2, 0.27):
    add("crunch", tb, crunch(), 0.22, pan=0.25)
for tb in np.arange(S["line1"] + 2.6, S["chewB"], 0.27):
    add("crunch", tb, crunch(), 0.2, pan=0.25)
# G24: thụt xuống – răng rắc ngược
for i in range(3):
    add("crack", S["shrinkA"] + 0.35 * i, crack(0.3, 600), 0.22, pan=0.2)
# điện thoại rung trong túi phải (2 nhịp) – trước câu 2
for key in ["buzz1", "buzz2"]:
    n = int(0.28 * SR); k = np.arange(n) / SR
    add("buzz", S[key], (np.sin(2 * np.pi * 160 * k) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 23 * k)))) * np.minimum(1, np.minimum(k, n / SR - k) / 0.02), 0.25, pan=0.4)
# G25: rút điện thoại (áo sột soạt), úp xuống bùn (tiếng bùn nhão)
add("rustle", S["phoneA"] + 0.1, rustle(0.4), 0.1, pan=0.3)
n = int(0.3 * SR); k = np.arange(n) / SR
add("mud", S["pressB"] - 0.25, bandnoise(n, 120, 1500) * np.exp(-k / 0.08) * (1 + 0.5 * np.sin(2 * np.pi * 30 * k)), 0.25, pan=0.0)
# cỏ sột soạt dưới chân nó, giữa các tiếng đếm
add("grass", S["feetA"] + 0.1, rustle(0.5), 0.13, pan=0.45)
add("grass", S["line4"] + 1.53, rustle(0.2), 0.12, pan=0.45)
# nền: đèn natri rè to dần tới lúc vỡ; gió; lúc nó lê: sỏi sột soạt + bước nặng; tim đập (của TÔI) từ lúc úp điện thoại
lampOn = (t < S["silence"]).astype(float)
hum = (0.6 * np.sin(2 * np.pi * 120 * t) + 0.3 * np.sin(2 * np.pi * 240 * t) + 0.15 * bandnoise(N, 2000, 6000)) * (0.019 + 0.03 * np.clip((t - S["grow3"]) / (S["silence"] - S["grow3"]), 0, 1)) * lampOn
wind = 0.018 * bandnoise(N, 200, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t))
walk = np.clip((t - S["walkA"]) / 0.5, 0, 1) * np.clip((S["walkB"] - t) / 0.5, 0, 1)
drag = bandnoise(N, 700, 5000) * (0.6 + 0.4 * np.sin(2 * np.pi * (1 / 1.5) * t) ** 2) * 0.06 * walk
steps = np.zeros(N)
for tb in np.arange(S["walkA"] + 0.75, S["walkB"], 1.5):
    i0 = int(tb * SR); n = int(0.3 * SR); k = np.arange(n) / SR
    steps[i0:i0 + n] += (np.sin(2 * np.pi * 45 * k) * np.exp(-k / 0.06))[:max(0, min(n, N - i0))] * 0.22
heart = np.zeros(N)
for tb in np.arange(S["pressB"], D, 0.62):
    for dt, a in ((0, 1.0), (0.16, 0.6)):
        i0 = int((tb + dt) * SR); n = int(0.12 * SR); k = np.arange(n) / SR
        heart[i0:i0 + n] += (np.sin(2 * np.pi * 52 * k) * np.exp(-k / 0.035))[:max(0, min(n, N - i0))] * 0.2 * a
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (hum + wind + drag + steps + heart) * (1 - 0.45 * duck)
L_ += bed * 0.95 + drag * 0.2; R_ += bed
# luật kênh: 1 giây im lặng tuyệt đối trước cú choang
sil = slice(int(S["silence"] * SR), int(S["crash"] * SR))
L_[sil] = 0; R_[sil] = 0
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
