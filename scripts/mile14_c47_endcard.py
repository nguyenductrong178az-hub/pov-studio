#!/usr/bin/env python3
"""Mile 14 tập 1, C47 — thẻ kết 8 s: giữ khung cuối C46 (tối đi 60%), câu hỏi "What would you do?" + 2 lựa chọn + "Part 2: Face Down".
Âm thanh: chỉ còn mưa (máy bán tải tắt dần trong 0,6 s), mưa nhỏ dần về im lặng. Không nhạc.
  python3 scripts/mile14_c47_endcard.py → out/mile14/c47/{rain.wav,card.ass}
  rồi ffmpeg (xem scripts/mac/RENDER-C26-HET.command): khung cuối c41-part.mp4 lặp 8 s + làm tối + card.ass + rain.wav
"""
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out/mile14/c47"
OUT.mkdir(parents=True, exist_ok=True)
D = 8.0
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


# mưa (cùng công thức nền C36/C41) + đuôi máy bán tải tắt trong 0,6 s để không bị cụt tiếng
rain = 0.12 * bandnoise(N, 900, 8000)
for _ in range(int(D * 260)):
    i = rng.integers(0, N - 500); k = np.arange(500)
    rain[i:i + 500] += rng.uniform(0.05, 0.25) * bandnoise(500, 2000, 7000) * np.exp(-k / 70)
ph = 2 * np.pi * 31 * t
engine = ((0.5 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.2 * np.sin(3.02 * ph)) + 0.4 * bandnoise(N, 40, 300)) * 0.135 * np.clip(1 - t / 0.6, 0, 1)
fade = np.clip(1 - (t - 3.0) / 4.6, 0, 1) ** 1.5  # mưa giữ 3 s rồi nhỏ dần, 0,4 s cuối im hẳn
L = 0.08 * rain * fade + engine
R = 0.08 * np.roll(rain, 2400) * fade + engine
mix = np.stack([L, R], 1)
pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", str(OUT / "rain.wav")], input=pcm.tobytes(), check=True)


def ts(x):
    return f"0:{int(x // 60):02d}:{x % 60:05.2f}"


fade_in = lambda ms: f"{{\\fad({ms},0)}}"
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       "Style: Q,DejaVu Sans,76,&H00FFFFFF,&H00FFFFFF,&H00141414,&H80000000,-1,0,0,0,100,100,1,0,1,3,2,5,0,0,0,1",
       "Style: Opt,DejaVu Sans,40,&H00F2F2F2,&H00F2F2F2,&H00141414,&H80000000,0,0,0,0,100,100,0,0,1,2.4,1.5,4,0,0,0,1",
       "Style: Small,DejaVu Sans,30,&H00B8B8B8,&H00B8B8B8,&H00141414,&H80000000,0,0,0,0,100,100,2,0,1,2,1,2,0,0,0,1",
       "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
E = ts(D)
ass += [
    f"Dialogue: 0,{ts(0.3)},{E},Q,,0,0,0,,{{\\pos(960,330)\\fad(350,0)}}What would you do?",
    # A đỏ tín hiệu, B petrol: hai lựa chọn tách màu rõ (chữ cái), nội dung trắng
    f"Dialogue: 0,{ts(1.3)},{E},Opt,,0,0,0,,{{\\pos(330,520)\\fad(300,0)}}{{\\c&H3023B5&\\b1}}A{{\\c&HF2F2F2&\\b0}}   Rip the tarp off right now, with Cole one step away.",
    f"Dialogue: 0,{ts(2.3)},{E},Opt,,0,0,0,,{{\\pos(330,610)\\fad(300,0)}}{{\\c&H838A3F&\\b1}}B{{\\c&HF2F2F2&\\b0}}   Turn off your radio like he says, and be alone with him in the dark.",
    f"Dialogue: 0,{ts(3.6)},{E},Q,,0,0,0,,{{\\pos(960,760)\\fs34\\b0\\c&HD0D0D0&\\fad(300,0)}}Comment A or B.",
    f"Dialogue: 0,{ts(4.6)},{E},Small,,0,0,0,,{{\\pos(960,980)\\fad(400,0)}}Mile 14 · Part 2: Face Down",
]
(OUT / "card.ass").write_text("\n".join(ass) + "\n", encoding="utf-8")
print(f"→ {OUT} · {D:.1f} s")
