#!/usr/bin/env python3
"""Mile 14 tập 1, C36–C40 (tấm bạt): 2 bước tới cửa sổ sau, "Something's under that tarp." → tay vươn vào, Cole chộp cổ tay (áo sột soạt) →
"Don't touch it. Wait for the tow." / "Who called a tow?" → xa xa một chiếc xe chạy chậm lại, dừng, tắt máy.
Hình: Lot.tsx (chế độ arrive, nối liền C35). Thời điểm: khối TA trong src/scenes/mile14/Lot.tsx (JSON).
Giọng: /mnt/project-files/mile14/audio/c22-c46 (12-me, 13-cole, 14-me).
  python3 scripts/mile14_c36_assets.py → out/mile14/c36/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c36"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c22-c46"))
src = (ROOT / "src/scenes/mile14/Lot.tsx").read_text(encoding="utf-8")
NB = json.loads(re.search(r"export const NB = (\{.*?\});", src).group(1))
PH = json.loads(re.search(r"export const PH = (\{.*?\});", src).group(1))
MU = json.loads(re.search(r"export const MU = (\{.*?\});", src).group(1))
TA = json.loads(re.search(r"export const TA = (\{.*?\});", src).group(1))
D = TA["dur"]
T_OFF = NB["dur"] + PH["dur"] + MU["dur"]  # nền nối tiếp cuối C35
LINES = [("12-me.mp3", "ME", TA["line12"], "Something's under that tarp."),
         ("13-cole.mp3", "COLE", TA["line13"], "Don't touch it. Wait for the tow."),
         ("14-me.mp3", "ME", TA["line14"], "Who called a tow?")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(36)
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




def buzz(dur=0.55):
    """điện thoại rung trong túi áo vải: ù trầm ~170 Hz, vải lạo xạo nhẹ"""
    n = int(dur * SR); k = np.arange(n) / SR
    env = np.minimum(1, k / 0.02) * np.minimum(1, (dur - k) / 0.03)
    hum = np.sign(np.sin(2 * np.pi * 172 * k)) * 0.5 + np.sin(2 * np.pi * 344 * k) * 0.3
    return (hum * 0.6 + 0.4 * bandnoise(n, 150, 900)) * env


def click():
    """bấm nút tắt cuộc gọi: tách nhỏ"""
    n = int(0.05 * SR); k = np.arange(n) / SR
    return (bandnoise(n, 2500, 8000) * np.exp(-k * 300) + 0.4 * np.sin(2 * np.pi * 1600 * k) * np.exp(-k * 200))




def horn(dur):
    """còi ô tô hai tông (~420 + 520 Hz), méo nhẹ, vào/ra gắt"""
    n = int(dur * SR); k = np.arange(n) / SR
    x = np.tanh(2.5 * (np.sin(2 * np.pi * 420 * k) + 0.8 * np.sin(2 * np.pi * 523 * k) + 0.3 * np.sin(2 * np.pi * 1046 * k)))
    env = np.minimum(1, k / 0.015) * np.minimum(1, (dur - k) / 0.04)
    return x * env


def slam():
    """cửa xe sập mạnh: cú đập trầm + kim loại rung"""
    n = int(0.6 * SR); k = np.arange(n) / SR
    return 1.2 * np.sin(2 * np.pi * 62 * k) * np.exp(-k * 14) + 0.6 * bandnoise(n, 60, 1200) * np.exp(-k * 20) + 0.25 * np.sin(2 * np.pi * 740 * k) * np.exp(-k * 9)


def lock():
    """khoá cửa trung tâm: cạch kim loại khô"""
    n = int(0.1 * SR); k = np.arange(n) / SR
    return bandnoise(n, 900, 6000) * np.exp(-k * 120) + 0.7 * np.sin(2 * np.pi * 330 * k) * np.exp(-k * 80)


for i, st in enumerate(TA["steps"]):
    add("step", st - 0.01, step(), 0.38, pan=-0.2 if i % 2 else 0.2)
add("grab", TA["grab"] - 0.03, rustle(0.4) + 0.6 * bandnoise(int(0.4 * SR), 80, 400) * np.exp(-np.arange(int(0.4 * SR)) / SR * 18), 0.35, pan=-0.2)


def far_engine(dur):
    """xe ở xa: máy trầm chạy chậm dần rồi tắt (rất nhỏ)"""
    n = int(dur * SR); k = np.arange(n) / SR
    f = 38 - 12 * np.clip(k / (dur - 0.9), 0, 1)
    ph_ = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, k / 0.6) * np.clip((dur - k) / 0.12, 0, 1)
    return (np.sin(ph_) + 0.4 * np.sin(2 * ph_) + 0.3 * bandnoise(n, 40, 250)) * env


add("farcar", TA["coleturn"][0], far_engine(TA["caroff"] - TA["coleturn"][0]), 0.07, pan=0.3)

# nền = cuối C20–C21: máy bán tải ngay trước mặt + xe tôi xa phía sau + mưa
tt = t + T_OFF
ph = 2 * np.pi * 31 * tt
engine = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * tt)) + 0.4 * bandnoise(N, 40, 300)
engine *= 0.135
mph = 2 * np.pi * 31 * (tt + 5.0)
mycar = (0.5 * np.sin(mph) + 0.3 * np.sin(2 * mph) + 0.2 * np.sin(3.02 * mph)) * (1 + 0.12 * np.sin(2 * np.pi * 6.3 * (tt + 5.0))) + 0.35 * bandnoise(N, 40, 260)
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
    g = (0.8, 0.82) if who == "COLE" else (0.8, 0.8)  # Cole ngay trước mặt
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
