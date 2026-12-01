#!/usr/bin/env python3
"""Ghost Scarecrow tập 1, Phần 8 (G31–G36): xe về nhà không đèn, bật đèn phòng, bù nhìn ngoài vườn, tắt đèn, tin của bố, mặt nó áp kính, 00:09–00:31.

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
OUT = ROOT / "out/scarecrow/p8"
OUT.mkdir(parents=True, exist_ok=True)
VOICE_DIR = Path(os.environ.get("VOICE_DIR", str(ROOT / "out/audio/scarecrow-p8")))
src = (ROOT / "src/scenes/scarecrow/Stop.tsx").read_text(encoding="utf-8")
STL = json.loads(re.search(r"export const STL8 = (\{.*?\});", src, re.S).group(1))
D = STL["dur"]
LINES = [("01-me.mp3", "ME", STL["line1"], "There was no scarecrow there before."),
         ("02-me.mp3", "ME", STL["line2"], "The light. The light!")]
VO = {"01-me.mp3", "02-me.mp3"}  # thì thầm trong đầu

SR = 48000
N = int(SR * D)
rng = np.random.default_rng(89)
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


def wood_step():
    n = int(0.2 * SR); k = np.arange(n) / SR
    return np.sin(2 * np.pi * 110 * k) * np.exp(-k / 0.04) * 0.8 + 0.4 * bandnoise(n, 300, 3000) * np.exp(-k / 0.02)


def switch():
    n = int(0.05 * SR); k = np.arange(n) / SR
    return bandnoise(n, 1500, 8000) * np.exp(-k / 0.006) + 0.5 * np.sin(2 * np.pi * 900 * k) * np.exp(-k / 0.01)


# G31: xe lăn bánh trên sỏi (máy là nền); tắt máy khi đỗ
n = int(0.5 * SR); k = np.arange(n) / SR
add("engine-off", S["park"] + 0.2, (np.sin(2 * np.pi * 30 * k) * np.exp(-k / 0.12) + 0.3 * bandnoise(n, 60, 400) * np.exp(-k / 0.1)), 0.3)
n = int(0.08 * SR); add("latch", S["pushA"] - 0.05, bandnoise(n, 800, 6000) * env(n, 0.001, 0.015), 0.35, pan=0.3)
add("creak", S["pushA"] + 0.1, creak(0.5), 0.1, pan=0.35)
add("rustle", S["outA"] + 0.1, rustle(0.8), 0.12)
for i, tb in enumerate(np.arange(S["outA"] + 0.7, S["walkA"], 0.45)):
    add("step", tb, gravel_step(False), 0.16, pan=0.1 if i % 2 else -0.1)
for i, tb in enumerate(np.arange(S["walkA"] + 0.1, S["walkB"], 0.5)):
    add("step", tb, wood_step(), 0.2, pan=0.1 if i % 2 else -0.1)
# G32: tách công tắc → đèn bật; bước tới cửa sổ
add("switch", S["on"], switch(), 0.5, pan=-0.3)
for i, tb in enumerate(np.arange(S["winA"] + 0.2, S["winB"], 0.55)):
    add("step", tb, wood_step(), 0.16, pan=0.1 if i % 2 else -0.1)
# G34: chạy lại công tắc (bước gấp nằm trong nền vì đang nói), đập tắt
add("switch", S["slap"], switch() * 1.4, 0.6, pan=-0.3)
# G35: bước về cửa sổ trong tối, điện thoại rung 2 nhịp, rút ra
for i, tb in enumerate(np.arange(S["win2A"] + 0.25, S["win2B"], 0.6)):
    add("step", tb, wood_step(), 0.12, pan=0.1 if i % 2 else -0.1)
for i in range(2):
    n = int(0.28 * SR); k = np.arange(n) / SR
    add("buzz", S["buzz"] + i * 0.36, (np.sin(2 * np.pi * 160 * k) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 23 * k)))) * np.minimum(1, np.minimum(k, n / SR - k) / 0.02), 0.25, pan=0.35)
add("rustle", S["phoneA"] + 0.05, rustle(0.45), 0.1, pan=0.3)
# G36: im 1 s tuyệt đối → CỘC lên kính
n = int(0.6 * SR); k = np.arange(n) / SR
knock = np.sin(2 * np.pi * 180 * k) * np.exp(-k / 0.05) + 0.6 * bandnoise(n, 800, 5000) * np.exp(-k / 0.03) + 0.25 * np.sin(2 * np.pi * 2300 * k) * np.exp(-k / 0.12)
add("knock", S["knock"], knock, 0.8)
# nền: máy xe (tới lúc đỗ), sỏi dưới bánh, gió ngoài trời (nhỏ khi vào nhà), đèn trần rè rè rất khẽ khi bật
eng = (np.sin(2 * np.pi * 26 * t) + 0.5 * np.sin(2 * np.pi * 52 * t) + 0.3 * bandnoise(N, 60, 500)) * 0.045 * (t < S["park"] + 0.2)
roll = bandnoise(N, 800, 5000) * 0.02 * np.clip(1 - np.abs(t - 3.5) / 3.5, 0, 1) * (t < S["park"])
wind = 0.014 * bandnoise(N, 200, 1800) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.13 * t)) * np.where(t > S["walkA"] + 0.5, 0.35, 1.0)
buzzL = ((t > S["on"]) & (t < S["slap"])) * (0.5 * np.sin(2 * np.pi * 120 * t) + 0.2 * bandnoise(N, 2000, 6000)) * 0.008
rush = np.zeros(N)
for tb in np.arange(S["rushA"] + 0.3, S["rushB"], 0.38):
    i1 = int(tb * SR); x = wood_step()[: max(0, min(int(0.2 * SR), N - i1))]; rush[i1:i1 + len(x)] += x * 0.12
duck = np.convolve(speech.astype(float), np.ones(int(0.15 * SR)) / int(0.15 * SR), "same")
bed = (eng + roll + wind + buzzL + rush) * (1 - 0.45 * duck)
L_ += bed; R_ += bed
# luật kênh: 1 s im lặng tuyệt đối sau cú tắt đèn và trước cú cộc
for a, b in ((S["slap"] + 0.06, S["slap"] + 1.06), (S["silence"], S["knock"])):
    sl = slice(int(a * SR), int(b * SR)); L_[sl] = 0; R_[sl] = 0
bad = [f"{k} {a:.2f}–{b:.2f}" for k, a, b in placed if speech[int(a * SR):int(b * SR)].any()]
if bad:
    raise SystemExit("SFX check failed (đè lên thoại): " + ", ".join(bad))
for (x0, _, a0, _), (_, _, a1, _) in zip(voices, voices[1:]):
    if a1 < a0 + len(x0) / SR + 0.3 - 1e-6:
        raise SystemExit(f"câu ở {a1:.2f} bắt đầu sớm hơn 0,3 s sau file trước (hết {a0 + len(x0) / SR:.2f})")

mix = np.stack([L_, R_], 1)
for x, who, t0, _ in voices:
    i0 = int(t0 * SR); n = min(len(x), N - i0)
    gl, gr = (0.85, 0.5) if who == "DAD" else (0.8, 0.8)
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
