#!/usr/bin/env python3
"""The Column · Phần 1 (H1.01–H1.09): âm thanh + phụ đề.

Hình: src/scenes/column/Cell.tsx (khối CTL = thời điểm, JSON).
Giọng: VOICE_DIR (mặc định out/audio/column-p1): 01-me, 02-me (V.O.), 03-abel, 04-me, 05-abel.
Nguồn nhìn thấy: đèn huỳnh quang trần (ù 100 Hz, chớp theo lampI trong Cell.tsx) · hơi thở của TÔI · bàn tay chạm/trượt trên bê tông mép lỗ ·
viên sỏi lăn rơi xuống lỗ · áo sột soạt + tay chống sàn khi ngồi dậy · Abel mài dao trên bê tông (xoẹt, mỗi nhịp CTL.stroke) ·
công tắc đèn pin "tách" · áo/ giày sột soạt ở tầng trên khi khuôn mặt thò ra và thụt vào.
  python3 scripts/column_p1_assets.py → out/column/p1/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/column/p1"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/column-p1")))
src = (ROOT / "src/scenes/column/Cell.tsx").read_text(encoding="utf-8")
C = json.loads(re.search(r"export const CTL = (\{.*?\});", src, re.S).group(1))
D = C["dur"]
LINES = [("01-me.mp3", "ME", C["line1"], "Where am I?"),
         ("02-me.mp3", "ME", C["line2"], "Forty-eight?"),
         ("03-abel.mp3", "ABEL", C["line3"], "Took you long enough."),
         ("04-me.mp3", "ME", C["line4"], "Who are you?"),
         ("05-abel.mp3", "ABEL", C["line5"], "Wrong question. Ask how many are up there.")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(48)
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


def slap(x):
    """vang ngắn của phòng bê tông: một tiếng dội 47 ms + một tiếng 113 ms"""
    y = x.copy()
    for d, g in ((int(0.047 * SR), 0.14), (int(0.113 * SR), 0.07)):
        y[d:] += x[:len(x) - d] * g
    return y


voices = []
speech = np.zeros(N, bool)
for fn, who, t0, text in LINES:
    x = load(VOICE_DIR / fn)
    x = x / (np.abs(x).max() + 1e-9) * (0.85 if who == "ME" else 0.95)
    if who == "ABEL":
        x = np.concatenate([x, np.zeros(int(0.15 * SR))])
    x = slap(x)
    voices.append((x, who, t0, text))
    lv = np.sqrt(np.convolve(x ** 2, np.ones(960) / 960, "same")); on = np.nonzero(lv > lv.max() * 0.05)[0]
    speech[max(0, int((t0 + on[0] / SR - 0.05) * SR)):min(N, int((t0 + on[-1] / SR + 0.05) * SR))] = True

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0, soft=False):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    if n <= 0:
        return
    if soft and speech[i0:i0 + n].any():
        return  # hiệu ứng phụ trùng lời thoại thì bỏ
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def env(n, a, d):
    k = np.arange(n) / SR
    return np.minimum(1, k / a) * np.exp(-k / d)


def pant(dur, rate=1.2):
    n = int(dur * SR); k = np.arange(n) / SR
    cyc = np.abs(np.sin(np.pi * rate * k)) ** 2
    return bandnoise(n, 250, 3200) * cyc


def thump():
    n = int(0.12 * SR)
    return (np.sin(2 * np.pi * 70 * np.arange(n) / SR) * 0.8 + bandnoise(n, 100, 3000) * 0.5) * env(n, 0.001, 0.025)


def rustle(dur=0.7):
    n = int(dur * SR); k = np.arange(n) / SR
    e = np.sin(np.pi * k / dur) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * k) ** 2)
    return bandnoise(n, 1500, 8000) * e


def palm_tap():
    n = int(0.09 * SR)
    return bandnoise(n, 150, 1800) * env(n, 0.002, 0.018)


def grit(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    return bandnoise(n, 1800, 9000) * np.sin(np.pi * k / dur) ** 1.2 * (0.6 + 0.4 * rng.random(n))


def knife_stroke(dur=0.3):
    """xoẹt: kim loại cạ bê tông, sáng lên rồi tắt"""
    n = int(dur * SR); k = np.arange(n) / SR
    e = np.sin(np.pi * k / dur) ** 0.8
    return (bandnoise(n, 2500, 9500) * 0.8 + bandnoise(n, 900, 2500) * 0.4) * e * (0.8 + 0.2 * np.sin(2 * np.pi * 70 * k))


def click():
    n = int(0.05 * SR)
    return bandnoise(n, 1200, 6000) * env(n, 0.0008, 0.007)


def pebble():
    out = np.zeros(int(1.2 * SR))
    for tt, g in ((0.0, 1.0), (0.13, 0.7), (0.24, 0.45), (0.5, 0.18), (0.85, 0.08)):
        n = int(0.03 * SR); i = int(tt * SR)
        out[i:i + n] += bandnoise(n, 2500, 9000) * env(n, 0.0005, 0.005) * g
    return out


# 1. thở dốc của TÔI lúc tỉnh dậy, rồi lúc ngồi dậy; chỉ nằm giữa các câu
add("pant", 0.1, pant(C["line1"] - 0.2, 1.3), 0.16)
add("pant", C["line1"] + 1.7, pant(0.9, 1.2), 0.1, soft=True)

# 2. bàn tay chống xuống bê tông, trượt qua mép lỗ, hụt, rụt lại
add("tap", C["reachA"] + 0.55, palm_tap(), 0.35, pan=0.3)
add("grit", C["slip"] - 0.05, grit(0.45), 0.1, pan=0.3)
add("tap", C["slip"] + 0.55, palm_tap() * 0.5, 0.2, pan=0.3)
add("pebble", C["pebble"], pebble(), 0.12, pan=0.15)
# 3. ngồi dậy: áo sột soạt + tay trái chống sàn
add("rustle", C["sitA"] - 0.05, rustle(1.2), 0.16)
add("tap", C["sitA"] + 0.3, palm_tap(), 0.25, pan=-0.3)
add("rustle", C["sitB"] - 0.5, rustle(0.6), 0.1)
# 4. xoẹt xoẹt: Abel mài dao (sau câu 2, trước câu của Abel)
k = 0
while C["scrapeA"] + k * C["stroke"] < C["scrapeB"] - 0.25:
    add("stroke", C["scrapeA"] + k * C["stroke"], knife_stroke(0.3), 0.3, pan=-0.45)
    k += 1
# 5. rút đèn pin sột soạt rồi bật "tách"
add("rustle", C["flashA"] - 0.02, rustle(C["click"] - C["flashA"] - 0.05), 0.1, pan=0.3)
add("click", C["click"], click(), 0.4, pan=0.25)
# 6. ngẩng nhìn lỗ, khuôn mặt thò ra rồi thụt vào
add("shuffle", C["faceA"] - 0.1, rustle(0.5), 0.07, pan=0.0)
add("shuffle", C["faceB"] - 0.05, rustle(0.4), 0.07, pan=0.0)
add("shuffle", C["lookA"] + 0.1, rustle(0.7), 0.08, pan=-0.2, soft=True)

# nền: đèn huỳnh quang ù 100 Hz (tắt theo nhịp chớp), gió thoáng từ lỗ
dips = [(C["bup"], 0.09), (C["bup"] + 0.2, 0.05), (0.45, 0.04), (5.3, 0.06), (12.0, 0.05), (19.9, 0.07)]
lamp = np.ones(N)
for a, w in dips:
    lamp[int(a * SR):int((a + w) * SR)] = 0
hum = (0.6 * np.sin(2 * np.pi * 100 * t) + 0.3 * np.sin(2 * np.pi * 200 * t) + 0.15 * bandnoise(N, 2500, 7000)) * 0.014 * lamp
shaft = 0.03 * bandnoise(N, 40, 220) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * t))
bup = np.zeros(N); i0 = int(C["bup"] * SR); th = thump(); bup[i0:i0 + len(th)] += th * 0.22
for a, w in dips[1:]:
    i = int((a + w) * SR); m = int(0.012 * SR)
    if not speech[i:i + m].any():
        bup[i:i + m] += bandnoise(m, 1500, 6000) * 0.05
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (hum + shaft) * (1 - 0.4 * duck) + bup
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
    name = "Me" if who == "ME" else "Abel"
    col = "&H7AD29F&" if who == "ME" else "&H5AA0E6&"
    body = f"{{\\i1}}{text}{{\\i0}}" if i < 2 else text  # V.O. (thì thầm trong đầu) in nghiêng
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb)},Line,,0,0,0,,{{\\c{col}\\fs28}}{name}{{\\c&HFFFFFF&\\fs34}}  {body}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng · đỉnh {pk:.2f}")
