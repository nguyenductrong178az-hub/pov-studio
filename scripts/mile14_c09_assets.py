#!/usr/bin/env python3
"""Mile 14 tập 1, C09–C12 (trong xe tuần tra, đường hạt 9, 2:17 AM): phụ đề (ASS) + SFX tự tạo bằng code + bản mix.

Thời điểm lấy thẳng từ `DTL` trong src/scenes/mile14/Drive.tsx (hình và tiếng cùng một nguồn).
Nguồn nhìn thấy của mọi âm thanh:
  - máy xe + lốp xe trên đường đất ướt (đang ngồi trong xe, thấy vô lăng, táp-lô, đồng hồ tốc độ),
  - mưa gõ lên kính chắn gió và mái (thấy giọt nước đọng trên kính),
  - cần gạt nước quét (thấy cần gạt chạy, đúng khung hình),
  - tiếng rè radio trước/sau câu của Mari (đèn LED xanh trên micro vai sáng).
Không nhạc, không ù nền. Mưa/máy xe được hạ khi có thoại.
Giọng: $VOICE_DIR/C10.mp3 (ME), C11.mp3 (MARI, lọc như radio).
Đầu ra: out/mile14/c09/subs.ass, sfx.wav, mix.wav
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
import sys
PART2 = "--part2" in sys.argv  # clip C13–C14
OUT = ROOT / ("out/mile14/c13" if PART2 else "out/mile14/c09")
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c09-c16"))

src = (ROOT / "src/scenes/mile14/Drive.tsx").read_text(encoding="utf-8")
body = re.search(r"export const DTL = \{(.*?)\};", src, re.S).group(1)
TL = {k: json.loads(v) for k, v in re.findall(r"(\w+)\s*:\s*(\[[^\]]*\]|[\d.]+)", body)}
D = float(re.search(r"DRIVE_DURATION_S\s*=\s*([\d.]+)", src).group(1))
T0 = 0.0
if PART2:
    T0 = float(re.search(r"DRIVE2_START_S\s*=\s*([\d.]+)", src).group(1))
    D = float(re.search(r"DRIVE2_DURATION_S\s*=\s*([\d.]+)", src).group(1))
# đổi mọi mốc thời gian sang giây của clip
TL = {k: ([x - T0 for x in v] if isinstance(v, list) else v - T0) for k, v in TL.items()}
WIPE_UP = 0.45

LINES = [
    ("C13", "ME", TL["me13"], "Someone's inside. I saw a phone light up."),
    ("C14", "ME", TL["me14"], "It just turned its lights on."),
] if PART2 else [
    ("C10", "ME", TL["me10"], "Van on the shoulder. Mile twelve. No lights."),
    ("C11", "MARI", TL["mari11"], "Nobody reported a van out there."),
]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(9)


def tt(sec):
    return np.arange(int(sec * SR)) / SR


def bandnoise(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(f, n)
    return y / (np.abs(y).max() + 1e-9)


def env(n, a, r):
    e = np.ones(n)
    ka, kr = min(n, int(a * SR)), min(n, int(r * SR))
    if ka: e[:ka] = np.linspace(0, 1, ka)
    if kr: e[-kr:] *= np.linspace(1, 0, kr)
    return e


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").copy()


def radio_filter(x):
    """giọng qua radio cầm tay: 350–2800 Hz, bão hoà, lẫn chút nhiễu"""
    f = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    f *= 1 / (1 + (350 / np.maximum(fr, 1)) ** 4) / (1 + (fr / 2800) ** 4)
    y = np.fft.irfft(f, len(x))
    y /= np.abs(y).max() + 1e-9
    y = np.tanh(3.0 * y) / np.tanh(3.0)
    return y + 0.03 * bandnoise(len(y), 500, 4000)


def smooth(t, a, b):
    k = np.clip((t - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


# ---- giọng
voices, speech = {}, np.zeros(N, bool)
for lid, spk, (a, b), _ in LINES:
    hit = sorted(VOICE_DIR.glob(f"{lid}.*"))
    if hit:
        x = load(hit[0])
        x = x / (np.abs(x).max() + 1e-9)
        voices[lid] = (spk, a, radio_filter(x) * 0.5 if spk == "MARI" else x * 0.8)
        b = a + len(x) / SR
    speech[int(a * SR):int(b * SR)] = True

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0, under_speech=False):
    i0 = int(round(t0 * SR))
    n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan))
    R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR, under_speech))


def wiper(sec=2 * WIPE_UP):
    """mô-tơ gạt nước rì rì + cao su miết kính, tiếng 'cộc' nhỏ ở hai đầu hành trình"""
    n = int(sec * SR); t = np.arange(n) / SR
    motor = (0.5 * np.sin(2 * np.pi * 95 * t) + 0.3 * np.sin(2 * np.pi * 190 * t)) * 0.35
    squeak = bandnoise(n, 900, 3500) * (0.4 + 0.6 * np.abs(np.sin(np.pi * t / WIPE_UP)))
    y = (motor + 0.6 * squeak) * env(n, 0.04, 0.05)
    for tc in (WIPE_UP, sec - 0.02):
        i = int(tc * SR); k = np.arange(min(1500, n - i))
        y[i:i + len(k)] += 0.9 * np.sin(2 * np.pi * 160 * k / SR) * np.exp(-k / 220)
    return y


def squelch(sec=0.16):
    """rè mở kênh radio: nhiễu trắng gắt rồi tắt bằng tiếng click"""
    n = int(sec * SR)
    y = bandnoise(n, 800, 6500) * env(n, 0.005, 0.03)
    y[:200] += np.linspace(1, 0, 200) * 0.8
    return y


for w in TL["wipes"]:
    if 0 <= w < D:
        add("wiper", w, wiper(), 0.22)
if not PART2:
    add("squelch", TL["squelch"], squelch(), 0.3, pan=-0.6)
    m_end = TL["mari11"][0] + (len(voices["C11"][2]) / SR if "C11" in voices else 2.6)
    add("squelch_end", m_end + 0.03, squelch(0.08), 0.25, pan=-0.6)

# nền: máy xe (vòng tua theo tốc độ) + lốp trên đường đất ướt + mưa trên kính/mái
t = np.arange(N) / SR
tg = t + T0  # đồng hồ chung của Drive.tsx
v = 13 + (0.8 - 13) * smooth(tg, 1.3, 3.5)
v = v + (9 - v) * smooth(tg, 10.6, 13.6)  # C13: tăng tốc rời chiếc van
rpm_f = 38 + 3.2 * v
ph = 2 * np.pi * np.cumsum(rpm_f) / SR
engine = 0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph + 0.3) + 0.15 * np.sin(3 * ph)
engine = engine * 0.5 + 0.5 * bandnoise(N, 40, 220) * 0.6
tires = bandnoise(N, 150, 1800) * (0.15 + 0.85 * (v / 13))
gravel = np.zeros(N)
for _ in range(int(D * 90)):
    i = rng.integers(0, N - 600); k = np.arange(600)
    gravel[i:i + 600] += rng.uniform(0.1, 0.4) * (v[i] / 13) * bandnoise(600, 1500, 6000) * np.exp(-k / 90)
rain = 0.1 * bandnoise(N, 1200, 7000)
for _ in range(int(D * 120)):
    i = rng.integers(0, N - 800); k = np.arange(800)
    rain[i:i + 800] += rng.uniform(0.1, 0.45) * np.sin(2 * np.pi * rng.uniform(1800, 4500) * k / SR) * np.exp(-k / rng.uniform(50, 120))
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (0.09 * engine + 0.05 * tires + 0.05 * gravel + 0.07 * rain) * (1 - 0.55 * duck)
L_ += bed
R_ += bed * 0.95

bad = [f"{k} {a:.2f}–{b:.2f} s đè lên thoại" for k, a, b, u in placed if not u and speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed:\n  " + "\n  ".join(bad))


def write_wav(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(path)],
                   input=pcm.tobytes(), check=True)


sfx = np.stack([L_, R_], 1)
write_wav(OUT / "sfx.wav", sfx)
mix = sfx.copy()
for lid, (spk, a, x) in voices.items():
    i0 = int(a * SR); n = min(len(x), N - i0)
    pan = {"ME": (0.8, 0.8), "MARI": (0.85, 0.5)}[spk]  # radio trên vai trái
    mix[i0:i0 + n, 0] += x[:n] * pan[0]
    mix[i0:i0 + n, 1] += x[:n] * pan[1]
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
(OUT / "gain.json").write_text(json.dumps({"gain": 0.95 / pk if pk > 0.95 else 1.0}))  # C14b nối tiếp nền C14 đúng mức này
write_wav(OUT / "mix.wav", mix)

NAMES = {"ME": "Me", "MARI": "Mari (radio)"}
COLORS = {"ME": "&H7AD29F&", "MARI": "&HE0B08A&"}


def ass_time(x):
    return f"0:{int(x // 60):02d}:{x % 60:05.2f}"


ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Line,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2.2,1,2,260,260,62,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
for lid, spk, (a, b), text in LINES:
    if lid in voices:
        x = np.abs(voices[lid][2]); w = int(0.02 * SR)
        lv = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, "same"))
        on = np.nonzero(lv > lv.max() * 0.08)[0]
        a, b = a + on[0] / SR, a + on[-1] / SR
    ass.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b + 0.12)},Line,,0,0,0,,{{\\c{COLORS[spk]}\\fs28}}{NAMES[spk]}{{\\c&HFFFFFF&\\fs34}}  {text}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · giọng: {', '.join(voices) or 'chưa có'} · {len(placed)} hiệu ứng + nền máy xe/mưa")
