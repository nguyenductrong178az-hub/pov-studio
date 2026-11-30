#!/usr/bin/env python3
"""Ghost Scarecrow tập 1, Phần 2 (G05–G07): bố nghe máy, TÔI vào nhà chờ ngồi dưới đèn, 11:43 PM.

Hình: src/scenes/scarecrow/Stop.tsx (khối STL = thời điểm, JSON).
Giọng: VOICE_DIR (mặc định out/audio/scarecrow-p2): 01-dad, 03-dad (BỐ, Richard, lọc như loa điện thoại áp tai phải), 02/04-me (nói thành tiếng), 05/06-me (V.O.).
Nguồn nhìn thấy: xe buýt (máy dầu nhỏ dần + xì phanh hơi) · bước chạy trên lề sỏi · thở dốc của chính TÔI ·
đèn natri rè rè (cột đèn trong khung) · một bước tới cột trạm · ngón tay gõ tấm nhựa bảng giờ ·
áo khoác gió sột soạt khi rút điện thoại · ngón cái chạm màn hình · tiếng chờ máy (ringback) trong loa điện thoại áp tai.
  python3 scripts/scarecrow_p2_assets.py → out/scarecrow/p2/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/scarecrow/p2"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/scarecrow-p2")))
src = (ROOT / "src/scenes/scarecrow/Stop.tsx").read_text(encoding="utf-8")
STL = json.loads(re.search(r"export const STL2 = (\{.*?\});", src, re.S).group(1))
D = STL["dur"]
LINES = [("01-dad.mp3", "DAD", STL["line1"], "Yeah? What is it?"),
         ("02-me.mp3", "ME", STL["line2"], "Dad, it's me. I... missed the bus."),
         ("03-dad.mp3", "DAD", STL["line3"], "The last bus? Seriously? ...Fine. Twenty minutes. Stay at the stop. Stay under the light so I can see you."),
         ("04-me.mp3", "ME", STL["line4"], "Okay. Sorry."),
         ("05-me.mp3", "ME", STL["line5"], "Only light for miles."),
         ("06-me.mp3", "ME", STL["line6"], "A scarecrow. Way out by the trees.")]
VO = {"05-me.mp3", "06-me.mp3"}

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
# 1. hồi chuông chờ cuối (nối từ Phần 1) rồi tiếng nhấc máy "cạch" trong loa điện thoại ở tai phải
rb_n = int(S["pickup"] * SR); k = np.arange(rb_n) / SR
rb = (np.sin(2 * np.pi * 440 * k) + np.sin(2 * np.pi * 480 * k)) * np.minimum(1, (rb_n / SR - k) / 0.03)
add("ring", 0.0, rb * 0.5 + 0.02 * bandnoise(rb_n, 300, 3400), 0.18, pan=0.5)
add("click", S["pickup"] + 0.02, tap() * 0.6, 0.2, pan=0.5)
# 2. bố cúp máy: 3 tiếng bíp ngắn trong loa (điện thoại còn ở tai)
for i in range(3):
    n = int(0.12 * SR); k = np.arange(n) / SR
    add("beep", S["hang"] + i * 0.22, np.sin(2 * np.pi * 480 * k) * np.minimum(1, np.minimum(k, n / SR - k) / 0.01), 0.1 * (1 - 0.3 * i), pan=0.5)
# 3. áo khoác sột soạt khi cất điện thoại vào túi phải
add("rustle", S["pocketA"] - 0.05, rustle(0.7), 0.12, pan=0.3)
# 4. bước chân, khớp đáy nhún máy quay (Stop.tsx camAt2: h -= 0.035·|sin((t-walkA)·2π·1.1)|): 2 bước sỏi rồi 2 bước bê tông nhà chờ
for i in range(4):
    ts = S["walkA"] + (i + 0.5) / 2.2
    add("step", ts - 0.02, gravel_step(False) if i < 2 else concrete_step(), 0.3 if i < 2 else 0.22, pan=0.12 if i % 2 else -0.12)
# 5. ngồi xuống: ghế gỗ kẽo kẹt
add("creak", S["sitB"] - 0.08, creak(), 0.25)
# 6. thiêu thân đập vào kính đèn (đèn ở trên, bên phải)
add("moth", S["mothHit"], tap() * 0.9, 0.16, pan=0.45)

# nền: đèn natri rè 120 Hz (cột đèn ngay cạnh, to dần khi ngồi gần hơn) + gió rất nhẹ qua cỏ khô trước mặt
hum = (0.6 * np.sin(2 * np.pi * 120 * t) + 0.3 * np.sin(2 * np.pi * 240 * t) + 0.15 * bandnoise(N, 2000, 6000)) * 0.012
hum *= 1 + 0.6 * np.clip((t - S["walkA"]) / 2.5, 0, 1)
wind = 0.02 * bandnoise(N, 200, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t))
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (hum + wind) * (1 - 0.45 * duck)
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
