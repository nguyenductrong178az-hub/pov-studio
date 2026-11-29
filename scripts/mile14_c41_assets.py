#!/usr/bin/env python3
"""Mile 14 tập 1, C41–C46 (bộ đàm): radio trên vai xì một tiếng, Mari: "Cole checked in from mile fourteen at two-oh-five."
→ "The call came at two-fifteen." / "You were here before anyone called." → Cole: "Turn off your radio." (tay với lên radio)
→ im lặng: điện thoại dưới tấm bạt rung, màn hình sáng xuyên lớp nhựa → radio xì: Mari "Line two is ringing again."
Hình: Lot.tsx (chế độ arrive, nối liền C40). Thời điểm: khối RA trong src/scenes/mile14/Lot.tsx (JSON).
Giọng: /mnt/project-files/mile14/audio/c22-c46 (15-mari, 16-me, 17-me, 18-cole, 19-mari). Giọng Mari lọc như qua bộ đàm.
  python3 scripts/mile14_c41_assets.py → out/mile14/c41/{mix.wav,subs.ass}
"""
import json
import os
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c41"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", "/mnt/project-files/mile14/audio/c22-c46"))
src = (ROOT / "src/scenes/mile14/Lot.tsx").read_text(encoding="utf-8")
NB = json.loads(re.search(r"export const NB = (\{.*?\});", src).group(1))
PH = json.loads(re.search(r"export const PH = (\{.*?\});", src).group(1))
MU = json.loads(re.search(r"export const MU = (\{.*?\});", src).group(1))
TA = json.loads(re.search(r"export const TA = (\{.*?\});", src).group(1))
RA = json.loads(re.search(r"export const RA = (\{.*?\});", src).group(1))
D = RA["dur"]
T_OFF = NB["dur"] + PH["dur"] + MU["dur"] + TA["dur"]  # nền nối tiếp cuối C40
LINES = [("15-mari.mp3", "MARI", RA["line15"], "Detective? Cole checked in from mile fourteen at two-oh-five."),
         ("16-me.mp3", "ME", RA["line16"], "The call came at two-fifteen."),
         ("17-me.mp3", "ME", RA["line17"], "You were here before anyone called."),
         ("18-cole.mp3", "COLE", RA["line18"], "Turn off your radio."),
         ("19-mari.mp3", "MARI", RA["line19"], "Detective? Line two is ringing again.")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(41)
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

def radioize(x):
    """giọng qua bộ đàm vai: dải 350–3200 Hz, nén méo nhẹ, lẫn chút nhiễu sóng"""
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    f[(fr < 350) | (fr > 3200)] = 0
    y = np.fft.irfft(f, len(x))
    y = np.tanh(3.0 * y / (np.abs(y).max() + 1e-9)) * 0.8
    y += 0.025 * bandnoise(len(x), 1500, 6000)
    return y / (np.abs(y).max() + 1e-9) * 0.8


voices = []
speech = np.zeros(N, bool)
for fn, who, t0, text in LINES:
    x = load(VOICE_DIR / fn)
    x = x / (np.abs(x).max() + 1e-9) * 0.85
    if who == "MARI":
        x = radioize(x)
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


def squelch(dur=0.3, open_=True):
    """bộ đàm: tiếng xì mở kênh (nhiễu trắng gắt) + bíp ngắn"""
    n = int(dur * SR); k = np.arange(n) / SR
    env = np.minimum(1, k / 0.008) * np.clip((dur - k) / 0.03, 0, 1) * (np.exp(-k * 6) if open_ else 1)
    beep = 0.35 * np.sin(2 * np.pi * (1450 if open_ else 1150) * k) * (k < 0.06)
    return bandnoise(n, 900, 7000) * env + beep


def muffled_buzz(dur=0.5):
    """điện thoại rung dưới tấm bạt nhựa trên ghế sau: ù trầm bị bóp, nhựa lạo xạo"""
    n = int(dur * SR); k = np.arange(n) / SR
    env = np.minimum(1, k / 0.02) * np.minimum(1, (dur - k) / 0.03)
    hum = np.sign(np.sin(2 * np.pi * 168 * k)) * 0.5 + 0.3 * np.sin(2 * np.pi * 336 * k)
    f = np.fft.rfft(hum); fr = np.fft.rfftfreq(n, 1 / SR); f[fr > 700] = 0
    return (np.fft.irfft(f, n) + 0.25 * bandnoise(n, 400, 3000) * np.abs(bandnoise(n, 10, 40))) * env


v15 = voices[0]
lv = np.sqrt(np.convolve(v15[0] ** 2, np.ones(960) / 960, "same")); end15 = v15[2] + np.nonzero(lv > lv.max() * 0.05)[0][-1] / SR
add("squelch", RA["squelch"][0], squelch(RA["squelch"][1] - RA["squelch"][0]), 0.22, pan=-0.45)
add("squelch-off", end15 + 0.08, squelch(0.12, False), 0.14, pan=-0.45)
add("rustle", RA["rustle"] - 0.05, rustle(0.3), 0.05, pan=0.35)
for j in range(2):  # hai hồi rung trong khoảng lặng
    add("buzz", RA["tarpphone"][0] + 0.15 + 0.62 * j, muffled_buzz(0.42), 0.09, pan=0.35)
add("squelch2", RA["squelch2"][0] - 0.02, squelch(0.15), 0.22, pan=-0.45)

# nền = như C36–C40: máy bán tải ngay trước mặt + xe tôi xa phía sau + mưa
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
    g = (0.62, 0.8) if who == "MARI" else (0.8, 0.82) if who == "COLE" else (0.8, 0.8)  # Mari: bộ đàm trên vai trái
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
    col, name = {"COLE": ("&H7AC2E8&", "Cole"), "MARI": ("&HE0B08A&", "Mari (radio)")}.get(who, ("&H7AD29F&", "Me"))
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb)},Line,,0,0,0,,{{\\c{col}\\fs28}}{name}{{\\c&HFFFFFF&\\fs34}}  {text}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s · thoại {spans} · {len(placed)} hiệu ứng · đỉnh {pk:.2f}")
