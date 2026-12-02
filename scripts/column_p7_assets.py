#!/usr/bin/env python3
"""The Column · Phần 7 (H7.01–H7.10): âm thanh + phụ đề. Hình: src/scenes/column/Part7.tsx (CTL7). Giọng: VOICE_DIR (mặc định out/audio/column-p7).
Nguồn nhìn thấy: khí xì từ khe tường · ho (ABEL, TÔI) · ngã xuống sàn · thở · ruồi bay · ABEL nức nở · xích sàn · khay rỗng rơi.
  python3 scripts/column_p7_assets.py → out/column/p7/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/column/p7"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/column-p7")))
src = (ROOT / "src/scenes/column/Part7.tsx").read_text(encoding="utf-8")
C = json.loads(re.search(r"export const CTL7 = (\{.*?\});", src, re.S).group(1))
D = C["dur"]
LINES = [("01-abel.mp3", "ABEL", C["line1"], "No! It's too early!"),
         ("02-me.mp3", "ME", C["line2"], "One seventy-one..."),
         ("03-abel.mp3", "ABEL", C["line3"], "Nothing reaches this far down. Nothing... except them.")]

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
    x = x / (np.abs(x).max() + 1e-9) * (0.85 if who == "ME" else 0.95 if who == "ABEL" else 0.9)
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


def clang():
    n = int(0.5 * SR); k = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * k) * g for f, g in ((1180, 1), (1830, 0.6), (2610, 0.4))) * np.exp(-k / 0.09) * 0.4 + bandnoise(n, 3000, 9000) * env(n, 0.0005, 0.01) * 0.3


def step():
    n = int(0.09 * SR)
    return (bandnoise(n, 80, 900) * 0.8 + np.sin(2 * np.pi * 60 * np.arange(n) / SR) * 0.4) * env(n, 0.002, 0.022)


def rattle(dur):
    n = int(dur * SR)
    clk = (rng.random(n) > 0.9993).astype(float)
    return np.convolve(clk, np.exp(-np.arange(int(0.03 * SR)) / (0.006 * SR)), "same") * bandnoise(n, 1500, 7000) * 6


def tick():
    n = int(0.04 * SR)
    return bandnoise(n, 1500, 5000) * env(n, 0.0005, 0.006)


def chew(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    return bandnoise(n, 300, 3500) * (np.sin(2 * np.pi * 3.2 * k) ** 4) * 0.8


def whoosh(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    return bandnoise(n, 200, 4000) * np.sin(np.pi * k / dur) ** 1.5


def sizzle(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    return bandnoise(n, 3000, 12000) * np.exp(-k / (dur * 0.35)) * (0.5 + 0.5 * rng.random(n))
QUIET0, BANG = 0.0, 0.0

QUIET0, BANG = 0.0, 0.0
def snore(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    cyc = np.clip(np.sin(2 * np.pi * 0.28 * k), 0, 1) ** 1.5
    return (bandnoise(n, 80, 600) * 0.9 + bandnoise(n, 600, 2500) * 0.3) * cyc * (0.8 + 0.2 * np.sin(2 * np.pi * 30 * k))
def bare_step():
    n = int(0.12 * SR)
    return (bandnoise(n, 120, 1100) * 0.7 + np.sin(2 * np.pi * 55 * np.arange(n) / SR) * 0.3) * env(n, 0.003, 0.03)
def zap(dur=0.35):
    n = int(dur * SR); k = np.arange(n) / SR
    return (bandnoise(n, 100, 400) * 0.9 + np.sin(2 * np.pi * 120 * k) * 0.6) * np.exp(-k / 0.09)
QUIET0, BANG = 0.0, 0.0
def breath(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    return bandnoise(n, 250, 3500) * (np.abs(np.sin(np.pi * 1.1 * k)) ** 2) * 0.8
def ting():
    n = int(0.5 * SR); k = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * k) * g for f, g in ((2400, 1), (3700, 0.5))) * np.exp(-k / 0.07) * 0.35
QUIET0, BANG = C["bang"] - 1.0, C["bang"]
def hiss(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    return bandnoise(n, 2500, 11000) * np.minimum(1, k / 0.25) * np.minimum(1, (dur - k) / 0.6)
def cough():
    n = int(0.28 * SR); k = np.arange(n) / SR
    return (bandnoise(n, 200, 2500) * 0.9 + np.sin(2 * np.pi * 140 * k) * 0.3) * env(n, 0.004, 0.07)
def buzz(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    f = 210 + 25 * np.sin(2 * np.pi * 0.7 * k)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sign(np.sin(ph)) * 0.3 + np.sin(2 * ph) * 0.3) * (0.4 + 0.6 * np.sin(np.pi * k / dur)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * k) ** 2)
def sob(dur):
    n = int(dur * SR); k = np.arange(n) / SR
    cyc = np.clip(np.sin(2 * np.pi * 1.6 * k), 0, 1) ** 3
    return bandnoise(n, 300, 2600) * cyc * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * k))
EXTRA = np.zeros(N)
_h = hiss(C["black"] - C["hissA"]); EXTRA[int(C["hissA"] * SR):int(C["hissA"] * SR) + len(_h)] += _h * 0.12  # nền: khí xì (nguồn: khe tường), hạ khi có thoại
for i, tc in enumerate((C["smokeA"] + 0.2, C["smokeA"] + 0.6, C["line1"] - 0.5, C["coverA"] + 0.4, C["coverA"] + 1.1)):
    add("cough", tc, cough(), 0.35 if i % 2 == 0 else 0.25, pan=-0.3 if i % 2 == 0 else 0.0, soft=True)
add("cough", C["coverB"] - 0.3, cough() * 0.7, 0.25, soft=True)
add("fall", C["fallB"], np.pad(thump() * 1.6, (0, 9600)), 0.45)
add("breath", C["openA"] + 0.2, breath(1.6), 0.15, soft=True)
_b = buzz(C["fliesB"] - C["fliesA"]); EXTRA[int(C["fliesA"] * SR):int(C["fliesA"] * SR) + len(_b)] += _b * 0.05  # nền: ruồi (thấy trên trần)
add("sob", C["sobA"], sob(C["chainA"] - C["sobA"] + 0.3), 0.16, pan=-0.35, soft=True)
add("chain", C["chainA"], rattle(C["bang"] - 1.05 - C["chainA"]), 0.25)
add("bang", C["bang"], clang() + np.pad(thump() * 1.2, (0, 24000 - 5760)), 0.6)
add("breath", C["bang"] + 0.4, breath(0.6), 0.2, soft=True)
hum = (0.6 * np.sin(2 * np.pi * 100 * t) + 0.3 * np.sin(2 * np.pi * 200 * t) + 0.15 * bandnoise(N, 2500, 7000)) * 0.014
shaft = 0.03 * bandnoise(N, 40, 220) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * t))
rumble = np.zeros(N)
chain = np.zeros(N)
bup = np.zeros(N)
quiet = ((t > QUIET0) & (t < BANG)).astype(float)
shaft = shaft * (1 - quiet)
hum = hum * (1 - quiet)
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (hum + shaft + rumble + chain) * (1 - 0.5 * duck) + bup + EXTRA * (1 - 0.8 * duck)
L_ += bed * 0.95; R_ += bed
L_ *= 1 - quiet; R_ *= 1 - quiet  # 1 s im lặng tuyệt đối trước khay rơi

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
    name = {"ME": "Me", "ABEL": "Abel", "UPPER": "Upstairs"}[who]
    col = {"ME": "&H7AD29F&", "ABEL": "&H5AA0E6&", "UPPER": "&HB0B0E0&"}[who]
    body = f"{{\\i1}}{text}{{\\i0}}" if False else text  # V.O. (thì thầm trong đầu) in nghiêng
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb)},Line,,0,0,0,,{{\\c{col}\\fs28}}{name}{{\\c&HFFFFFF&\\fs34}}  {body}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng · đỉnh {pk:.2f}")
