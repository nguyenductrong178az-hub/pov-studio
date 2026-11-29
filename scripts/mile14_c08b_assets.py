#!/usr/bin/env python3
"""Mile 14 tập 1, C08b (2:16 AM): ra cửa sau đồn, qua bãi đỗ ướt, mở cửa xe tuần tra, ngồi vào, đóng cửa, nổ máy.

Thời điểm đọc từ khối LTL trong src/scenes/mile14/Lot.tsx (hình và tiếng cùng một nguồn thời gian).
Không có thoại. Mọi tiếng đều có nguồn nhìn thấy: bước chân (camera nhún đúng lúc chạm), chốt thanh đẩy + bản lề cửa thép,
mưa (thấy hạt mưa; trước khi hé cửa chỉ nghe vọng qua tường), bíp điều khiển (xi-nhan nháy cùng lúc), tay nắm + cửa xe,
ghế, chìa khoá, củ đề + máy nổ (táp-lô sáng, xe rung), cần gạt.
Đầu ra: out/mile14/c08b/mix.wav
"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c08b"
OUT.mkdir(parents=True, exist_ok=True)
src = (ROOT / "src/scenes/mile14/Lot.tsx").read_text(encoding="utf-8")
D = float(re.search(r"LOT_DURATION_S\s*=\s*([\d.]+)", src).group(1))
block = src[src.index("export const LTL = {"):]
block = block[:block.index("\n};")]
TL = {k: float(v) for k, v in re.findall(r"(\w+):\s*([\d.]+)\s*,", block)}
STEPS = json.loads(re.search(r"steps:\s*(\[[^\]]*\])", block).group(1))
FLOORS = json.loads(re.search(r"stepFloor:\s*(\[[^\]]*\])", block).group(1))
SPAN = {k: json.loads(v) for k, v in re.findall(r"(mari|me):\s*(\[[^\]]*\])", block)}
VOICE_DIR = Path("/mnt/project-files/mile14/audio/c08b")
LINES = [("C08c", "MARI", "mari", "Unit three. Cole is not answering his radio."), ("C08d", "ME", "me", "Copy. I'm rolling. Keep trying him.")]

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(8)
t = np.arange(N) / SR


def bandnoise(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(f, n)
    return y / (np.abs(y).max() + 1e-9)


def lowpass(x, hz):
    f = np.fft.rfft(x)
    fr = np.fft.rfftfreq(len(x), 1 / SR)
    f *= 1 / (1 + (fr / hz) ** 4)
    return np.fft.irfft(f, len(x))


def smooth(x, a, b):
    k = np.clip((x - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").copy()


def radio_filter(x):
    """giọng qua bộ đàm vai: 350–2800 Hz, bão hoà, lẫn chút nhiễu (như C11)"""
    f = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    f *= 1 / (1 + (350 / np.maximum(fr, 1)) ** 4) / (1 + (fr / 2800) ** 4)
    y = np.fft.irfft(f, len(x)); y /= np.abs(y).max() + 1e-9
    y = np.tanh(3.0 * y) / np.tanh(3.0)
    return y + 0.03 * bandnoise(len(y), 500, 4000)


voices = {}
speech = np.zeros(int(SR * D), bool)
for lid, spk, key, _ in LINES:
    x = load(VOICE_DIR / f"{lid}.mp3"); x = x / (np.abs(x).max() + 1e-9)
    a = SPAN[key][0]
    voices[lid] = (spk, a, radio_filter(x) * 0.5 if spk == "MARI" else x * 0.8)
    speech[int(a * SR):int((a + len(x) / SR) * SR)] = True  # cả phần đuôi im lặng của file: hiệu ứng không được chen vào

L_, R_ = np.zeros(N), np.zeros(N)
placed = []


def add(kind, t0, x, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR)); n = min(len(x), N - i0)
    x = np.asarray(x[:n]) * gain
    L_[i0:i0 + n] += x * (1 - max(0.0, pan)); R_[i0:i0 + n] += x * (1 + min(0.0, pan))
    placed.append((kind, t0, t0 + n / SR))


def dec(sec, rate):
    k = np.arange(int(sec * SR)) / SR
    return k, np.exp(-k * rate)


def step(floor):
    k, e = dec(0.18, 40)
    n = len(k)
    if floor == "tile":  # đế ủng trên gạch: tiếng gõ khô + trầm
        return 0.8 * np.sin(2 * np.pi * 110 * k) * np.exp(-k * 55) + 0.6 * bandnoise(n, 1800, 7000) * np.exp(-k * 120)
    if floor == "concrete":  # bê tông ướt: lạo xạo cát
        return 0.7 * np.sin(2 * np.pi * 90 * k) * e + 0.7 * bandnoise(n, 900, 5000) * np.exp(-k * 35) * (0.6 + 0.4 * np.abs(bandnoise(n, 20, 90)))
    # nhựa đường ngập nước: trầm + nước bắn
    return 0.7 * np.sin(2 * np.pi * 80 * k) * e + 0.8 * bandnoise(n, 2000, 9000) * np.exp(-k * 30) + 0.3 * bandnoise(n, 300, 1500) * np.exp(-k * 45)


def metal_clunk(sec=0.35, f=(740, 1180, 1690)):
    k, e = dec(sec, 14)
    ring = sum(np.sin(2 * np.pi * fi * k + i) / (i + 1) for i, fi in enumerate(f)) * np.exp(-k * 18)
    return 0.9 * np.sin(2 * np.pi * 120 * k) * np.exp(-k * 35) + 0.5 * bandnoise(len(k), 1500, 6000) * np.exp(-k * 160) + 0.25 * ring


def creak(sec, f0, f1, amt=1.0):
    n = int(sec * SR); k = np.arange(n) / SR
    f = np.linspace(f0, f1, n) * (1 + 0.04 * np.sin(2 * np.pi * 23 * k))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sign(np.sin(ph)) * 0.3 + np.sin(2 * ph) * 0.3
    am = (0.5 + 0.5 * np.abs(bandnoise(n, 8, 40))) * np.sin(np.pi * k / sec) ** 0.6
    return amt * tone * am * 0.35


def beep(sec=0.075, f=2650):
    k = np.arange(int(sec * SR)) / SR
    return np.sign(np.sin(2 * np.pi * f * k)) * 0.5 * np.minimum(1, k / 0.004) * np.minimum(1, (sec - k) / 0.004)


def thunk(sec=0.5, f=62, rate=11):
    k, e = dec(sec, rate)
    return 1.0 * np.sin(2 * np.pi * f * k) * e + 0.5 * np.sin(2 * np.pi * 2.1 * f * k) * np.exp(-k * 25) + 0.35 * bandnoise(len(k), 200, 2500) * np.exp(-k * 40)


def jingle(sec=0.35, hits=7):
    n = int(sec * SR); x = np.zeros(n)
    for _ in range(hits):
        i = rng.integers(0, n - 2400); k = np.arange(2400) / SR
        fi = rng.uniform(3200, 7500)
        x[i:i + 2400] += rng.uniform(0.3, 1) * np.sin(2 * np.pi * fi * k) * np.exp(-k * 90)
    return x


# ---------------- bộ đàm vai: xè mở kênh trước câu Mari, click nhả nút sau câu của TÔI
def squelch(sec=0.13):
    n = int(sec * SR); y = bandnoise(n, 800, 6500) * np.minimum(1, np.arange(n) / (0.005 * SR)) * np.exp(-np.arange(n) / SR * 25)
    y[:200] += np.linspace(1, 0, 200) * 0.8
    return y


add("squelch", TL["squelch"], squelch(), 0.28, pan=-0.6)
add("ptt-click", SPAN["me"][1] + 0.05, squelch(0.06), 0.18, pan=-0.6)
# ---------------- bước chân (khớp LTL.steps, camera nhún cùng khung)
for i, (ts, fl) in enumerate(zip(STEPS, FLOORS)):
    add("step-" + fl, ts - 0.012, step(fl), 0.38 if fl != "tile" else 0.3, pan=-0.2 if i % 2 == 0 else 0.2)
# ---------------- cửa thép
add("bar-latch", TL["latch"], metal_clunk(), 0.55, pan=-0.2)
add("hinge-crack", TL["crackA"], creak(TL["crackB"] - TL["crackA"], 310, 380), 0.5, pan=-0.1)
add("hinge-open", TL["openA"], creak(TL["openB"] - TL["openA"], 360, 470), 0.65, pan=0.2)
# ---------------- điều khiển: bíp bíp + mô-tơ khoá (xi-nhan nháy ở fobPress+0.04 và +0.36)
for kx in (0, 1):
    add("fob-beep", TL["fobPress"] + 0.04 + kx * 0.32, beep(), 0.22, pan=0.35)
add("lock-actuator", TL["fobPress"] + 0.06, thunk(0.08, 180, 60), 0.18, pan=0.35)
add("keys-fob", TL["fobA"] + 0.05, jingle(0.3, 5), 0.06, pan=0.3)
# ---------------- cửa xe
k, e = dec(0.06, 120)
add("handle", TL["pull"], bandnoise(len(k), 1500, 6000) * e + 0.5 * np.sin(2 * np.pi * 400 * k) * e, 0.35, pan=-0.3)
add("door-unlatch", TL["doorA"] + 0.02, metal_clunk(0.25, (520, 860, 1240)) * 0.6 + np.concatenate([np.zeros(int(0.06 * SR)), 0.5 * bandnoise(int(0.19 * SR), 300, 3000) * np.exp(-np.arange(int(0.19 * SR)) / SR * 20)]), 0.4, pan=-0.35)
n = int(0.4 * SR)
add("seat", TL["sit"] - 0.05, 0.6 * bandnoise(n, 150, 1600) * np.exp(-np.arange(n) / SR * 7) + np.pad(creak(0.25, 140, 120, 0.6), (0, n - int(0.25 * SR))), 0.3)
add("door-slam", TL["slam"], thunk(0.6, 58, 9) + 0.4 * np.pad(metal_clunk(0.3, (430, 690, 980)), (0, int(0.3 * SR))), 0.9, pan=-0.45)
# ---------------- chìa khoá, khoá điện, máy
add("key-insert", TL["keyIn"] - 0.04, jingle(0.4, 9) + 0.6 * np.concatenate([bandnoise(int(0.05 * SR), 2500, 8000) * np.exp(-np.arange(int(0.05 * SR)) / SR * 90), np.zeros(int(0.35 * SR))]), 0.16, pan=0.25)
k, e = dec(0.05, 140)
add("ign-click", TL["turnA"] + 0.07, bandnoise(len(k), 2000, 7000) * e, 0.2, pan=0.25)
add("chime", TL["power"] + 0.03, np.sin(2 * np.pi * 1320 * np.arange(int(0.5 * SR)) / SR) * np.exp(-np.arange(int(0.5 * SR)) / SR * 7), 0.06)
# củ đề: mô-tơ rít + nén xi-lanh ~11 Hz, rồi máy bắt nổ
ca, cb = TL["crankA"], TL["crankB"]
n = int((cb - ca + 0.05) * SR); k = np.arange(n) / SR
crank = (0.4 * np.sin(2 * np.pi * (260 + 40 * k) * k) + 0.6 * bandnoise(n, 120, 900)) * (0.55 + 0.45 * np.maximum(0, np.sin(2 * np.pi * 11 * k)) ** 3)
crank *= np.minimum(1, k / 0.03)
add("starter", ca, crank, 0.3)
run = smooth(t, cb - 0.05, cb + 0.05)
rev = 1 + 0.45 * smooth(t, cb, cb + 0.18) * (1 - smooth(t, cb + 0.25, cb + 0.9))
ph = 2 * np.pi * np.cumsum(31 * rev) / SR
engine = (0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t)) + 0.35 * bandnoise(N, 40, 300)
engine *= run * (0.11 + 0.05 * (rev - 1))
# cần gạt quét một lượt
w0 = TL["wipe"]; n = int(0.9 * SR); k = np.arange(n) / SR
wip = 0.5 * np.sin(2 * np.pi * 95 * k) * np.sin(np.pi * k / 0.9) + 0.35 * bandnoise(n, 600, 2400) * np.sin(np.pi * k / 0.9) ** 2
add("wiper", w0, wip, 0.18)

# ---------------- mưa: qua tường (trầm, nhỏ) → hé cửa → ngoài trời → trong xe (gõ trên trần) → cửa đóng (nghẹt)
rain_out = 0.12 * bandnoise(N, 900, 8000)
for _ in range(int(D * 280)):
    i = rng.integers(0, N - 500); kk = np.arange(500)
    rain_out[i:i + 500] += rng.uniform(0.05, 0.25) * bandnoise(500, 2000, 7000) * np.exp(-kk / 70)
roof = np.zeros(N)
for _ in range(int(D * 120)):
    i = rng.integers(0, N - 1500); kk = np.arange(1500) / SR
    roof[i:i + 1500] += rng.uniform(0.1, 0.4) * np.sin(2 * np.pi * rng.uniform(700, 1600) * kk) * np.exp(-kk * 140)
roof = 0.4 * roof + 0.05 * bandnoise(N, 200, 1500)
muffled = lowpass(rain_out, 600) * 1.6
openness = 0.08 + 0.37 * smooth(t, TL["crackA"], TL["crackB"]) + 0.55 * smooth(t, TL["openA"], TL["openB"] + 0.5)
inside_car = smooth(t, TL["inCarA"], TL["inCarB"])
door_shut = smooth(t, TL["slam"] - 0.05, TL["slam"])
out_gain = openness * (1 - 0.55 * inside_car) * (1 - 0.8 * door_shut)
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (1 - 0.45 * duck) * 0.8 * (rain_out * out_gain + muffled * (1 - openness) * 0.35 + muffled * door_shut * 0.25) + roof * inside_car * (0.6 + 0.4 * door_shut) * 0.5 + engine
L_ += bed; R_ += bed

# kiểm tra: mọi hiệu ứng nằm trong clip và KHÔNG đè lên lời thoại
bad = [f"{kd} {a:.2f}" for kd, a, b in placed if a < 0 or a > D or speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed (ngoài clip / đè lên thoại): " + ", ".join(bad))
mix = np.stack([L_, R_], 1)
G_NORM = 0.75 / np.abs(mix).max()
mix *= G_NORM
for lid, (spk, a, x) in voices.items():
    i0 = int(a * SR); n = min(len(x), N - i0)
    pan = {"ME": (0.8, 0.8), "MARI": (0.85, 0.5)}[spk]  # bộ đàm trên vai trái
    mix[i0:i0 + n, 0] += x[:n] * pan[0]; mix[i0:i0 + n, 1] += x[:n] * pan[1]
pk = np.abs(mix).max()
if pk > 0.95:
    mix *= 0.95 / pk
    G_NORM *= 0.95 / pk
(OUT / "gain.json").write_text(json.dumps({"gain": float(G_NORM)}))  # C08c nối tiếp nền mưa/máy đúng mức này
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(OUT / "mix.wav")], input=pcm.tobytes(), check=True)
print(f"→ {OUT}/mix.wav · {D:.1f} s · {len(placed)} hiệu ứng + mưa/máy")


# ---------------- phụ đề: hiện đúng lúc bắt đầu nói, tắt 0,12 s sau khi nói xong
def ass_time(x):
    return f"0:{int(x // 60):02d}:{x % 60:05.2f}"


NAMES = {"ME": "Me", "MARI": "Mari (radio)"}
COLORS = {"ME": "&H7AD29F&", "MARI": "&HE0B08A&"}
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Line,DejaVu Sans,34,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,0,0,1,2.2,1,2,260,260,62,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
for lid, spk, key, text in LINES:
    _, a, x = voices[lid]
    xa = np.abs(x); w = int(0.02 * SR)
    lv = np.sqrt(np.convolve(xa ** 2, np.ones(w) / w, "same"))
    on = np.nonzero(lv > lv.max() * 0.08)[0]
    sa, sb = a + on[0] / SR, a + on[-1] / SR
    print(f"{lid}: nói {sa:.2f}–{sb:.2f} s")
    ass.append(f"Dialogue: 0,{ass_time(sa)},{ass_time(sb + 0.12)},Line,,0,0,0,,{{\\c{COLORS[spk]}\\fs28}}{NAMES[spk]}{{\\c&HFFFFFF&\\fs34}}  {text}")
(OUT / "subs.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
