// Ghost Scarecrow · Tập 1 „The Last Bus" · Phần 1 (G01–G04, 0–14 s): lỡ chuyến xe buýt cuối, trạm Route 47, Oregon, 11:41 PM.
// Một cú máy liền: chạy theo đèn hậu xe buýt → dừng cạnh nhà chờ → quay trái nhìn quanh → dò bảng giờ → rút điện thoại gọi bố.
// Bù nhìn (scarecrow.glb, có xương) đứng sẵn ở bìa rừng bên kia cánh đồng, không cử động trong phần này.
// Sơ đồ: locations/scarecrow-tram-xe/plan.json. Toạ độ cảnh: wx = x, wz = -y (plan), wy = cao. Yaw plan 0° = Bắc → yaw three = -yaw plan.
// Luật vật rắn: mọi vật đặc (transparent false, opacity 1, depthWrite true), panel mỏng DoubleSide, kính là mesh riêng.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { RAW_HFOV, canvasTex, loadTreeBin } from "../mile14/Scene";
import { buildRemyRig, type RemyRig } from "../mile14/Drive";
import { solveArm, grip, wpos, aim, type Arm } from "../mile14/Office";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type V3 = [number, number, number];
export const STOP_FPS = 30;
export const STOP_DURATION_S = 20.6;
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number, a: number, b: number) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const VFOV = (2 * Math.atan(Math.tan(deg(RAW_HFOV / 2)) * (9 / 16)) * 180) / Math.PI;
const P = (x: number, y: number, h = 0): V3 => [x, h, -y]; // plan → cảnh

// ---------------------------------------------------------------- thời gian (s)
// scripts/scarecrow_p1_assets.py đọc khối này bằng regex (JSON) → giữ dạng "khoá": số
export const STL = {
  "dur": 20.6,
  "waveA": 0.6, "waveB": 2.4,
  "stop": 3.0,
  "line1": 3.1,
  "lookA": 5.7, "lookB": 8.0,
  "line2": 6.0,
  "poleA": 8.1, "poleB": 8.9,
  "stepA": 8.3, "stepB": 9.0,
  "tap": 9.05,
  "traceA": 9.05, "traceB": 10.7,
  "line3": 9.4,
  "signA": 11.2, "signB": 12.3,
  "fieldA": 13.0, "fieldB": 14.2,
  "phoneA": 14.3, "phoneB": 15.2,
  "line4": 15.35,
  "dial": 17.5, "ear": 18.2,
  "ring": 18.5
};

// Phần 2 (G05–G07, clip riêng, nối liền khung cuối Phần 1): bố nghe máy → cất điện thoại → vào nhà chờ ngồi → thiêu thân → bù nhìn nghiêng đầu về phía đèn.
// scripts/scarecrow_p2_assets.py đọc khối này.
export const STL2 = {
  "dur": 32.6,
  "pickup": 0.6,
  "line1": 0.8,
  "line2": 3.3,
  "glanceA": 9.6, "glanceB": 12.2,
  "line3": 7.2,
  "line4": 17.15,
  "hang": 19.25,
  "lowerA": 19.4, "lowerB": 20.5,
  "pocketA": 21.0, "pocketB": 21.5,
  "turnA": 21.0, "walkA": 21.4, "walkB": 23.2,
  "sitA": 23.0, "sitB": 24.0,
  "tiltA": 21.5, "tiltB": 23.5,
  "upA": 24.1, "upB": 25.1,
  "line5": 24.7,
  "mothHit": 27.0,
  "fieldA": 27.4, "fieldB": 28.7,
  "line6": 28.9
};
export const P2_DURATION_S = 32.6;

// Phần 3 (G08–G10): xe thứ nhất ra từ khúc cua Đông, đèn pha quét ngang cánh đồng, vụt qua làm chói mắt → bù nhìn đã ra giữa đồng.
// scripts/scarecrow_p3_assets.py đọc khối này.
export const STL3 = {
  "dur": 21.3,
  "line1": 0.8,
  "glanceA": 0.3, "glanceB": 1.4,
  "sweepA": 1.5, "sweepB": 3.0,
  "standA": 3.2, "standB": 3.8,
  "line2": 3.9,
  "waveA": 4.0, "waveB": 6.3,
  "trackA": 4.0, "trackB": 4.8,
  "arcEnd": 6.7,
  "pass": 8.2,
  "glareA": 7.4, "glareB": 8.4,
  "move": 7.95,
  "adaptA": 8.3, "adaptB": 9.8,
  "line3": 8.95,
  "backA": 9.3, "backB": 10.3,
  "sitA": 11.0, "sitB": 11.6,
  "searchA": 11.8, "searchB": 14.2,
  "line4": 12.2,
  "leanA": 15.0, "leanB": 19.0,
  "line5": 17.2,
  "flick": 20.4
};
export const P3_DURATION_S = 21.3;
// Phần 4 (G11–G15): xe thứ hai (sedan màu be) quét đèn qua đồng → đầu bù nhìn xoay theo → xe dừng phía Tây trạm ("Dad?") → tài xế bỏ chạy
// → bù nhìn sang sát mương bên kia đường (37.2, 28.2), tay buông dài → đớp thiêu thân. scripts/scarecrow_p4_assets.py đọc khối này.
export const STL4 = {
  "dur": 31.6,
  "line1": 1.2,
  "trackA": 3.4, "trackB": 4.4,
  "arcEnd": 3.0, "stop": 9.0,
  "standA": 8.4, "standB": 9.0,
  "line2": 9.2,
  "move": 10.6,
  "go": 11.8,
  "line3": 12.3,
  "backA": 14.4, "backB": 15.6,
  "ditchA": 15.9, "ditchB": 16.9,
  "sitA": 17.2, "sitB": 17.8,
  "tiltA": 18.5, "tiltB": 21.8,
  "mothA": 21.8, "snap": 23.2,
  "upA": 24.0, "upB": 25.0,
  "line4": 25.0,
  "downA": 27.2, "downB": 28.3
};
export const P4_DURATION_S = 31.6;
// Phần 5 (G16–G20): điện thoại rung sáng → đầu quay về TÔI → ép vào ngực → 5 bước lùi (mắt dán vào nó) ra cạnh Tây nhà chờ
// → nằm sấp, nhìn qua vách kính hông: nó băng qua đường, tay kéo lê. scripts/scarecrow_p5_assets.py đọc khối này.
// Bước 1–5 chạm đất ngay TRƯỚC mỗi tiếng thì thầm (đếm tách thành 5 file 03–07; luật: hiệu ứng chỉ nằm giữa các câu, câu sau ≥ 0,3 s sau khi file trước hết).
export const STL5 = {
  "dur": 30.4,
  "buzz": 0.4,
  "phoneA": 0.6, "phoneB": 1.4,
  "line1": 1.3,
  "lookA": 1.6, "lookB": 2.1,
  "chestA": 4.4, "chestB": 5.0,
  "backA": 7.0, "backB": 7.8,
  "turnA": 8.2, "turnB": 9.2,
  "line2": 9.3,
  "pocketA": 11.0, "pocketB": 11.7,
  "faceA": 11.6, "faceB": 12.4,
  "standA": 12.0, "standB": 13.2,
  "s1": 14.0, "line3": 14.25,
  "s2": 15.9, "line4": 16.15,
  "s3": 17.76, "line5": 18.0,
  "roadA": 19.35, "roadB": 19.86,
  "s4": 20.12, "line6": 20.36,
  "s5": 21.92, "line7": 22.2,
  "proneA": 23.7, "proneB": 25.1,
  "line8": 24.9,
  "walkA": 24.9, "walkB": 29.9
};
export const P5_DURATION_S = 30.4;
// Phần 6 „It Eats the Light" (G21–G25): nối liền cuối Phần 5 (nằm sấp ở PRONE5). Nó vươn cao tới đèn → im 1 s → rắc, choang (đèn tắt thật)
// → nhai kính trong tối → thụt lại, vòng sau nhà chờ về phía TÔI → điện thoại rung trong túi → rút ra, úp xuống bùn → chân nó đứng sát mặt.
// scripts/scarecrow_p6_assets.py đọc khối này. Đếm tách 3 file (03–05), tiếng lê/cỏ nằm giữa các tiếng đếm.
export const STL6 = {
  "dur": 31.8,
  "stepA": 0.4, "stepB": 1.4,
  "grow1": 1.6, "grow2": 2.7, "grow3": 3.8, "grow4": 4.9, "grow5": 6.0, "growEnd": 7.0,
  "silence": 9.0, "crash": 10.0,
  "chewA": 10.9, "line1": 12.0, "chewB": 15.6,
  "shrinkA": 16.2, "shrinkB": 17.4,
  "walkA": 17.4, "walkB": 24.9,
  "lookA": 18.8, "lookB": 19.6,
  "buzz1": 19.4, "buzz2": 20.0,
  "line2": 20.5,
  "phoneA": 22.5, "phoneB": 23.0, "msgB": 23.5,
  "pressA": 23.5, "pressB": 24.2,
  "feetA": 25.0, "feetB": 25.8,
  "line3": 26.0, "line4": 27.9, "line5": 29.7
};
export const P6_DURATION_S = 31.8;
const LAMP6 = { x: 33.15, y: 20.55 }; // nó bước nửa bước tới thẳng dưới chao đèn (LAMP.headY 20.75) rồi vươn lên
const FEET6 = { x: 28.25, y: 14.9 }; // đứng sát bên phải mặt TÔI (PRONE5 27.35/15.05), cách ~0,7 m, phía Nam nhà chờ
// đường lê: dưới đèn → vòng phía Đông cột đèn (33.1/17.8, cách ≥ 0,85 m) → góc Đông Nam nhà chờ → dọc phía Nam (y 14.7) → cạnh mặt TÔI
const PATH6: [number, number][] = [[LAMP6.x, LAMP6.y], [34.0, 18.6], [33.95, 16.0], [33.0, 14.7], [29.0, 14.7], [FEET6.x, FEET6.y]];
const along = (pts: [number, number][], u: number): [number, number, number, number] => {
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = clamp01(u) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = Math.min(1, d / seg[i]); return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]]; } d -= seg[i]; }
  return [pts[pts.length - 1][0], pts[pts.length - 1][1], 0, -1];
};
// độ vươn (m thêm vào chiều cao): 5 nấc giật, mỗi nấc ~0,55 m; thu lại khi thụt xuống
const grow6 = (t: number) => {
  const S = STL6; let g = 0;
  [S.grow1, S.grow2, S.grow3, S.grow4, S.grow5].forEach((a) => { g += 0.55 * smooth(t, a, a + 0.45); });
  return g * (1 - smooth(t, S.shrinkA, S.shrinkB));
};
const lampOn6 = (t: number) => PART < 6 || (PART === 6 && t < STL6.crash);
// Phần 7 „Lights Off" (G26–G30): nối liền cuối Phần 6. Đèn pha xe bố tới từ phía Tây (làn Nam, chạy về Đông) → nó bước qua sát mặt TÔI ra giữa đường,
// vươn cao, dang tay chắn đèn → TÔI bật dậy chạy ra lề vẫy, hét → xe dừng, tắt đèn → mở cửa phụ, chui vào, đóng cửa → nó lê dọc thân xe tới cửa bên bố → bỏ đi về phía tua-bin.
// scripts/scarecrow_p7_assets.py đọc khối này.
export const STL7 = {
  "dur": 30.2,
  "lightA": 0.4,
  "turnA": 1.2, "turnB": 2.0,
  "walkA": 2.0, "walkB": 5.6,
  "growA": 5.6, "growB": 6.8, "raiseA": 5.8, "raiseB": 6.8,
  "standA": 6.6, "standB": 7.6,
  "runA": 7.6, "runB": 10.4,
  "line1": 8.0,
  "waveA": 10.4, "waveB": 11.9,
  "carStop": 11.0,
  "off": 12.0,
  "lowerA": 12.4, "lowerB": 13.2,
  "doorWalkA": 12.6, "doorWalkB": 15.0,
  "handA": 14.8, "handB": 15.3,
  "openA": 15.4, "openB": 16.2,
  "inA": 16.3, "inB": 17.7,
  "closeA": 17.8, "closeB": 18.5,
  "dadA": 18.7, "dadB": 19.4,
  "line2": 19.6,
  "creepA": 13.0, "creepB": 23.4,
  "scrapeA": 23.4, "scrapeB": 26.0,
  "leaveA": 26.4,
  "line3": 27.4
};
export const P7_DURATION_S = 30.2;
const CAR7 = { cx: 18.0, cy: 21.6 }; // tâm xe bố khi dừng (làn Nam, mũi xe về Đông); cửa phụ ở phía Nam (y 20.74), bản lề phía trước x 19.1; mũi xe x 20.2
const carX7 = (t: number) => { const v0 = 13, tb = (2 * 30) / v0, t0 = STL7.carStop - tb; if (t < t0) return CAR7.cx - 30 - v0 * (t0 - t); const u = Math.min(t - t0, tb); return CAR7.cx - 30 + v0 * u - (v0 / (2 * tb)) * u * u; }; // 13 m/s, phanh đều 30 m
const carL2P = (lx: number, lz: number): [number, number] => [carX7(99) + lz, CAR7.cy + lx]; // toạ độ cục bộ xe (đã dừng) → sơ đồ
const ROAD7 = { x: 30.5, y: 22.6 };
const PATH7A: [number, number][] = [[FEET6.x, FEET6.y], [28.0, 16.1], [28.2, 19.0], [ROAD7.x, ROAD7.y]]; // bước qua sát mặt TÔI (cách 1,2 m), qua phía Tây nhà chờ, cách cột trạm ≥ 0,6 m
const PATH7B: [number, number][] = [[ROAD7.x, ROAD7.y], [21.0, 23.15], [18.2, 23.2]]; // lê tới mũi xe rồi dọc sườn trái (bên bố), dừng cạnh cửa lái
const PATH7C: [number, number][] = [[18.2, 23.2], [19.6, 26.8], [28.0, 41.0]]; // bỏ đi qua cánh đồng về phía tua-bin đèn đỏ (Đông Bắc)
const DOORSTAND7 = { x: 17.75, y: 20.1 };
const SEAT7 = { x: 17.8, y: 21.22, eye: 1.12 };
const IN7: [number, number][] = [[DOORSTAND7.x, DOORSTAND7.y], [18.4, 20.3], [18.3, 20.9], [SEAT7.x, SEAT7.y]];
const RUN7 = { x: 25.0, y: 19.4 }; // lề Nam, cách mũi xe ~4,8 m, mép luồng đèn pha
// Phần 8 „Don't Open the Curtains" (G31–G36): nối liền cuối Phần 7 (ngồi ghế phụ, xe tối). Xe lăn bánh không đèn → TÔI cúi nhìn chân (khoang chân tối đen = chỗ chuyển cảnh,
// 20 phút sau) → xe rẽ vào sân nhà → mở cửa, xuống xe, qua hiên + hành lang (cửa nhà và cửa phòng bố để mở sẵn) → bật đèn phòng → ra cửa sổ: bù nhìn ngoài vườn
// → chạy lại đập tắt đèn → im 1 s → cánh đồng trống → điện thoại rung, tin của bố → ngẩng lên: mặt nó áp sát kính. scripts/scarecrow_p8_assets.py đọc khối này.
export const STL8 = {
  "dur": 30.6,
  "footA": 2.9, "cut": 4.0, "upA": 4.3, "upB": 5.3,
  "park": 7.0,
  "pushA": 7.2, "pushB": 7.9,
  "outA": 8.0, "outB": 9.6,
  "walkA": 9.6, "walkB": 12.0,
  "switchA": 11.9, "on": 12.45,
  "winA": 12.8, "winB": 15.0,
  "line1": 15.4,
  "line2": 18.2,
  "rushA": 18.5, "rushB": 20.9,
  "slap": 21.45,
  "backA": 22.6, "backB": 23.5,
  "win2A": 23.7, "win2B": 25.6,
  "buzz": 25.9,
  "phoneA": 26.2, "phoneB": 26.9,
  "riseA": 27.6, "riseB": 28.2,
  "silence": 28.3, "eyesA": 28.9, "knock": 29.3
};
export const P8_DURATION_S = 30.6;
// nhà: phía Bắc đường, cách trạm xe 70 m về Đông (sau chỗ chuyển cảnh). Mặt Nam có hiên + cửa chính (x 97.05–97.95, mở sẵn vào trong),
// hành lang x 97.0–98.4 / y 30–33.5, phòng ngủ x 98.4–102.6 / y 31.5–37.0, cửa phòng ở tường Tây y 32.4–33.3 (mở sẵn vào trong, bản lề phía Nam),
// công tắc cạnh cửa (98.45, 33.55, h 1.25), cửa sổ tường Bắc x 99.8–101.6 (bậu 0.9, đỉnh 2.0) nhìn ra vườn sau, hàng rào y 44, cánh đồng.
const HOUSE8 = { x0: 92.0, x1: 106.0, y0: 30.0, y1: 37.0, h: 2.6, fl: 0.15 };
const ROOM8 = { x0: 98.4, x1: 102.6, y0: 31.5, y1: 37.0 };
const WIN8 = { x0: 99.8, x1: 101.6, sill: 0.9, top: 2.0, y: 37.0 };
const SWITCH8 = { x: 98.47, y: 33.55, h: 1.25 };
const SC8 = { x: 100.3, y: 45.2 }; // ngoài hàng rào, trong vệt sáng hắt từ cửa sổ (~8 m)
const FACE8 = { x: 100.25, y: 37.28 }; // sát kính ngoài cửa sổ
const PARK8 = { x: 94.0, y: 28.6 };
const carPose8 = (t: number) => {
  const S = STL8;
  if (t < S.cut) { const x = CAR7.cx + 3 * (t - 1.5 * (1 - Math.exp(-t / 1.5))); return { x, y: CAR7.cy, hx: 1, hy: 0 }; }
  const k = clamp01((t - S.cut) / (S.park - S.cut)), u = 1 - (1 - k) ** 2;
  const A = [86, CAR7.cy], C = [94, CAR7.cy], E = [PARK8.x, PARK8.y];
  const x = (1 - u) ** 2 * A[0] + 2 * (1 - u) * u * C[0] + u * u * E[0], y = (1 - u) ** 2 * A[1] + 2 * (1 - u) * u * C[1] + u * u * E[1];
  let dx = 2 * (1 - u) * (C[0] - A[0]) + 2 * u * (E[0] - C[0]), dy = 2 * (1 - u) * (C[1] - A[1]) + 2 * u * (E[1] - C[1]);
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  return { x, y, hx: dx, hy: dy };
};
const carPose = (t: number) => PART === 8 ? carPose8(t) : { x: PART === 7 ? carX7(t) : CAR7.cx, y: CAR7.cy, hx: 1, hy: 0 };
const carLocal = (t: number, lx: number, lz: number): [number, number] => { const c = carPose(t); return [c.x + lz * c.hx - lx * c.hy, c.y + lz * c.hy + lx * c.hx]; };
const doorAng8 = (t: number) => deg(65) * smooth(t, STL8.pushA, STL8.pushB);
// xuống xe: lách ra sau mép cửa (mép sau cửa mở 65° ở ~(95.94, 29.18)), vòng qua rồi lên hiên
const OUT8: [number, number][] = [[94.38, 28.35], [95.25, 28.3], [96.3, 28.4], [97.25, 29.35]];
const WALK8: [number, number][] = [[97.25, 29.35], [97.5, 30.2], [97.7, 31.4], [97.75, 32.85], [98.75, 32.85]];
const TOWIN8: [number, number][] = [[98.75, 32.85], [99.6, 34.4], [100.25, 36.45]]; // ô kính trái (song cửa ở x 100.7 nằm bên phải)
const RUSH8: [number, number][] = [[100.25, 36.45], [99.7, 34.6], [98.85, 33.25]];
const BACK8: [number, number][] = [[98.85, 33.25], [99.8, 34.9], [100.25, 36.5]];
const doorAng7 = (t: number) => deg(70) * smooth(t, STL7.openA, STL7.openB) * (1 - smooth(t, STL7.closeA, STL7.closeB));
// lùi từng bước (mắt vẫn nhìn nó): trước nhà chờ → vòng ngoài vách kính Tây (x 28.43) → cạnh Tây, rồi nằm sấp tại PRONE5
const STEPS5: [number, number][] = [[30.3, 16.36], [29.4, 17.1], [28.4, 17.2], [27.85, 16.5], [27.8, 15.75], [27.45, 15.2]];
const PRONE5 = { x: 27.35, y: 15.05, eye: 0.38 };
const ROAD5 = { x0: 34.5, y0: 26.4, x1: 33.7, y1: 19.9 }; // nó băng qua đường về phía cột đèn
const SC4 = { x: 34.6, y: 27.3 }; // sát mương phía Bắc đường, trong quầng đèn natri, cách biển ELLERBY (36.1, 26.85) 1,6 m
// xe: ra khỏi khúc cua Đông (cùng khúc cua xe buýt khuất ở Phần 1) trên làn Bắc (y 24.9), chạy về Tây
const CAR3 = { cx: 58, cy: -0.2, R: 25.1, a0: 1.2 };
const carS4 = (t: number) => t < STL4.arcEnd ? -12 + 14 * t : t < STL4.stop ? 30 + 14 * (t - STL4.arcEnd) - (7 / 6) * (t - STL4.arcEnd) ** 2 : t < STL4.go ? 72 : 72 + 6 * (t - STL4.go) ** 2;
const carS3 = (t: number) => PART === 4 ? carS4(t) : t < STL3.arcEnd ? -10 + 6 * t : 30.2 + 6 * (t - STL3.arcEnd) + 8.2 * (t - STL3.arcEnd) ** 2;
const carAt3 = (t: number) => {
  const s = carS3(t), arc = CAR3.R * CAR3.a0;
  if (s < arc) { const a = CAR3.a0 - s / CAR3.R; return { x: CAR3.cx + CAR3.R * Math.sin(a), y: CAR3.cy + CAR3.R * Math.cos(a), hx: -Math.cos(a), hy: Math.sin(a) }; }
  return { x: CAR3.cx - (s - arc), y: CAR3.cy + CAR3.R, hx: -1, hy: 0 };
};
// bù nhìn: 60 m (bìa rừng) → giữa cánh đồng ~39 m, nhảy chỗ lúc mắt bị đèn pha làm chói (Phần 3)
const scarePos = (t: number): [number, number] => {
  if ((PART === 3 && t < STL3.move) || PART < 3) return [SCARECROW_A.x, SCARECROW_A.y];
  if ((PART === 4 && t < STL4.move) || PART === 3) return [31.0, 55.0];
  if (PART === 5) {
    const a = smooth(t, STL5.roadA, STL5.roadB), b = clamp01((t - STL5.walkA) / (STL5.walkB - STL5.walkA));
    return [lerp(lerp(SC4.x, ROAD5.x0, a), ROAD5.x1, b), lerp(lerp(SC4.y, ROAD5.y0, a), ROAD5.y1, b)];
  }
  if (PART === 8) {
    if (t < STL8.cut) { const [x, y] = along(PATH7C, (STL7.dur - STL7.leaveA + t) / 12); return [x, y]; }
    return t < STL8.slap + 0.5 ? [SC8.x, SC8.y] : [FACE8.x, FACE8.y];
  }
  if (PART === 7) {
    const S = STL7;
    if (t < S.walkB + 0.01) { const [x, y] = along(PATH7A, (t - S.walkA) / (S.walkB - S.walkA)); return [x, y]; }
    if (t < S.leaveA) { const [x, y] = along(PATH7B, (t - S.creepA) / (S.scrapeB - S.creepA)); return [x, y]; }
    const [x, y] = along(PATH7C, (t - S.leaveA) / 12); return [x, y];
  }
  if (PART === 6) {
    if (t < STL6.walkA) { const k = smooth(t, STL6.stepA, STL6.stepB); return [lerp(ROAD5.x1, LAMP6.x, k), lerp(ROAD5.y1, LAMP6.y, k)]; }
    const [x, y] = along(PATH6, (t - STL6.walkA) / (STL6.walkB - STL6.walkA)); return [x, y];
  }
  return PART > 5 ? [ROAD5.x1, ROAD5.y1] : [SC4.x, SC4.y];
};
const walking5 = (t: number) => (PART === 5 && ((t > STL5.roadA && t < STL5.roadB + 0.2) || (t > STL5.walkA && t < STL5.walkB))) || (PART === 6 && ((t > STL6.stepA && t < STL6.stepB) || (t > STL6.walkA && t < STL6.walkB))) || (PART === 7 && ((t > STL7.walkA && t < STL7.walkB) || (t > STL7.creepA && t < STL7.scrapeB) || t > STL7.leaveA)) || (PART === 8 && t < STL8.cut);
const hangAt = (t: number) => PART === 7 ? 1 - smooth(t, STL7.raiseA, STL7.raiseB) * (1 - smooth(t, STL7.lowerA, STL7.lowerB)) : PART > 4 || (PART === 4 && t >= STL4.move) ? 1 : 0; // tay buông dài (từ lúc đứng sát mương)
// chủ kênh 30.11: bỏ đoạn chói trắng / tối sầm, giữ hình bình thường (bản đã duyệt render trên iMac)
const glare3 = (t: number) => PART === -3 ? 0.92 * smooth(t, STL3.glareA, STL3.glareA + 0.35) * (1 - smooth(t, STL3.glareB - 0.25, STL3.glareB)) : 0;
const exposure3 = (t: number) => PART === -3 ? lerp(1, lerp(0.3, 1, smooth(t, STL3.adaptA, STL3.adaptB)), smooth(t, STL3.glareA + 0.3, STL3.adaptA)) : 1;
let PART = 1;

// ---------------------------------------------------------------- bố cục (theo plan.json)
const ROAD = { y0: 20.0, y1: 26.5 };
const SHELTER = { x0: 28.5, x1: 32.5, y0: 15.5, y1: 16.9, h: 2.45 };
const LAMP = { x: 33.1, y: 17.8, h: 6.5, headY: 20.75, headH: 5.85 }; // StreetLightRegular.fbx: cột 6,5 m, cần vươn 3 m ra đường
const POLE = { x: 27.5, y: 18.1 };
const SCARECROW = { x: 33.0, y: 78.0, h: 3.0 };
const SCARECROW_A = SCARECROW; // bìa rừng (rừng Bắc bắt đầu ở y 86), cách nhà chờ ~60 m
const SIGN = { x: 36.1, y: 26.85 };

// ---------------------------------------------------------------- máy quay
const SEAT = { x: 30.3, y: 16.05, eye: 1.2 }; // ghế gỗ (plan.json "ghe" seat 30.3/15.85), mắt khi ngồi
// đường đi Phần 2 (plan.json "vao-nha-cho"): cột trạm → vòng ngoài vách kính Tây → trước ghế
const WALK2: [number, number][] = [[27.45, 18.5], [28.2, 18.35], [29.5, 17.3], [30.3, 16.6]];
const walkPt = (u: number) => {
  const seg = WALK2.slice(1).map((q, i) => Math.hypot(q[0] - WALK2[i][0], q[1] - WALK2[i][1]));
  let d = u * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = Math.min(1, d / seg[i]); return [lerp(WALK2[i][0], WALK2[i + 1][0], k), lerp(WALK2[i][1], WALK2[i + 1][1], k)]; } d -= seg[i]; }
  return WALK2[WALK2.length - 1];
};
const camAt2 = (t: number) => {
  const S = STL2;
  // G05: đứng nghe điện thoại ở cột trạm (khung 0 = khung cuối Phần 1: yaw -355, pitch 0, nghiêng -4°)
  const breath = 0.004 * Math.sin(t * 2.2);
  const uw = smooth(t, S.walkA, S.walkB);
  const walking = t > S.walkA && t < S.walkB ? Math.sin(Math.PI * (t - S.walkA) / (S.walkB - S.walkA)) : 0;
  const ph = (t - S.walkA) * 2 * Math.PI * 1.1; // ~2,2 bước/s, bước nhỏ
  const bob = walking * 0.035 * Math.abs(Math.sin(ph));
  const [wx, wy] = walkPt(uw);
  const sit = smooth(t, S.sitA, S.sitB);
  const x = lerp(wx, SEAT.x, sit), y = lerp(wy, SEAT.y, sit);
  const sitBump = Math.exp(-(((t - S.sitB) / 0.09) ** 2)) * 0.025; // nhún khi chạm ghế
  const h = lerp(1.65, SEAT.eye, sit) - bob - sitBump + breath;
  // yaw: -355 (đồng) → nhìn xuống sỏi khi nghe → liếc cánh đồng → quay phải theo đường đi (108°) → quay tiếp ra trước ghế, ngồi nhìn Bắc (360) → ngẩng lên đèn (396) → hạ xuống bù nhìn (363)
  let yaw = -355 + 1.5 * Math.sin(t * 0.5);
  yaw = lerp(yaw, -335, smooth(t, S.glanceA, S.glanceA + 0.7) * (1 - smooth(t, S.glanceB - 0.6, S.glanceB)));
  yaw = lerp(yaw, 108, smooth(t, S.turnA, S.walkA + 0.6));
  yaw = lerp(yaw, 200, smooth(t, S.walkB - 0.9, S.walkB));
  yaw = lerp(yaw, 360, smooth(t, S.walkB - 0.2, S.sitB + 0.1));
  yaw = lerp(yaw, 397, smooth(t, S.upA, S.upB));
  yaw = lerp(yaw, 363, smooth(t, S.fieldA, S.fieldB));
  let pitch = lerp(0, -24, smooth(t, S.line2 - 0.6, S.line2 + 0.4)) + breath * 40;
  pitch = lerp(pitch, -4, smooth(t, S.glanceA, S.glanceA + 0.7) * (1 - smooth(t, S.glanceB - 0.6, S.glanceB)));
  pitch = lerp(pitch, -30, smooth(t, S.line4 - 0.3, S.line4 + 0.3)); // gật, cúi
  pitch = lerp(pitch, -4, smooth(t, S.hang, S.lowerA)); // ngẩng lên trong lúc tay hạ điện thoại (đi vòng dưới mép khung)
  pitch = lerp(pitch, -22, smooth(t, S.lowerB - 0.15, S.lowerB + 0.35)); // rồi mới nhìn xuống màn hình "Call ended"
  pitch = lerp(pitch, -8 - bob * 25, smooth(t, S.pocketA, S.walkA + 0.4));
  pitch = lerp(pitch, 0, smooth(t, S.sitA, S.sitB));
  pitch = lerp(pitch, 37, smooth(t, S.upA, S.upB));
  pitch = lerp(pitch, -1, smooth(t, S.fieldA, S.fieldB));
  const roll = lerp(-4 + 0.5 * Math.sin(t * 1.3), 0.4 * Math.sin(t * 1.1), smooth(t, S.hang, S.lowerB)) + walking * 1.5 * Math.sin(ph);
  return { pos: P(x, y, h), yaw: -yaw, pitch, roll };
};
const camAt3 = (t: number) => {
  const S = STL3;
  const breath = 0.004 * Math.sin(t * 2.2 + 0.7);
  const stand = smooth(t, S.standA, S.standB) * (1 - smooth(t, S.sitA, S.sitB));
  const lean = 0.06 * smooth(t, S.leanA, S.leanB);
  const x = SEAT.x, y = SEAT.y + 0.3 * stand + lean;
  const h = lerp(SEAT.eye, 1.55, stand) + breath - 0.02 * Math.exp(-(((t - S.sitB) / 0.09) ** 2));
  // yaw plan: 3 (bù nhìn) → 92 (đèn pha nhấp nháy sau rặng thông, qua vách kính Đông) → 22 (theo luồng sáng về cánh đồng) → bám theo xe → 3 (bìa rừng) → dò trái/phải → 1 (bù nhìn giữa đồng)
  let yaw = 3;
  yaw = lerp(yaw, 62, smooth(t, S.glanceA, S.glanceB));
  yaw = lerp(yaw, 22, smooth(t, S.sweepA, S.sweepB));
  const c = carAt3(t); const ey = y; const bearing = (Math.atan2(c.x - x, c.y - ey) * 180) / Math.PI;
  yaw = lerp(yaw, Math.max(-60, Math.min(95, bearing)), smooth(t, S.trackA, S.trackB) * (1 - smooth(t, S.backA, S.backB)));
  yaw = lerp(yaw, 3, smooth(t, S.backA, S.backB));
  const bump = (c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));
  yaw += -11 * bump(S.searchA + 0.5, 0.45) + 13 * bump(S.searchA + 1.5, 0.5) - 2 * smooth(t, S.searchB - 0.5, S.searchB);
  let pitch = breath * 40 + 2 * smooth(t, S.backA, S.backB) - 5 * smooth(t, S.searchA + 1.6, S.searchB);
  pitch -= 2 * stand;
  const roll = 0.4 * Math.sin(t * 1.1) + 1.5 * stand * Math.sin(t * 3);
  return { pos: P(x, y, h), yaw: -yaw, pitch, roll };
};
const camAt4 = (t: number) => {
  const S = STL4;
  const breath = 0.004 * Math.sin(t * 2.2 + 1.3);
  const stand = smooth(t, S.standA, S.standB) * (1 - smooth(t, S.sitA, S.sitB));
  const x = SEAT.x, y = SEAT.y + 0.3 * stand + 0.06; // nối khung cuối Phần 3 (đã chồm tới 6 cm)
  const beat = t > S.ditchB && t < S.upA ? 0.003 * Math.max(0, Math.sin(t * 2 * Math.PI * 1.9)) ** 8 : 0; // tim đập dội lên mắt
  const h = lerp(SEAT.eye, 1.55, stand) + breath - beat - 0.02 * Math.exp(-(((t - S.sitB) / 0.09) ** 2));
  const c = carAt3(t); const bearing = (Math.atan2(c.x - x, c.y - y) * 180) / Math.PI;
  let yaw = 1;
  const yawSc = (Math.atan2(SC4.x - x, SC4.y - y) * 180) / Math.PI;
  yaw = lerp(yaw, Math.max(-66, Math.min(95, bearing - 5)), smooth(t, S.trackA, S.trackB) * (1 - smooth(t, S.backA, S.backB)));
  yaw = lerp(yaw, yawSc, smooth(t, S.ditchA, S.ditchB));
  yaw = lerp(yaw, 37, smooth(t, S.upA, S.upB) * (1 - smooth(t, S.downA, S.downB)));
  yaw = lerp(yaw, yawSc, smooth(t, S.downA, S.downB));
  let pitch = breath * 40 - 2 * stand;
  pitch = lerp(pitch, -2, smooth(t, S.ditchA, S.ditchB));
  pitch = lerp(pitch, -9, smooth(t, S.sitB, S.tiltA));
  pitch = lerp(pitch, 8, smooth(t, S.tiltA, S.tiltB));
  pitch = lerp(pitch, 37, smooth(t, S.upA, S.upB) * (1 - smooth(t, S.downA, S.downB)));
  pitch = lerp(pitch, 4, smooth(t, S.downA, S.downB));
  pitch -= 3 * (1 - smooth(t, 0.5, 2.0)); // khung đầu = khung cuối Phần 3 (nhìn hơi xuống)
  pitch -= 2.5 * Math.exp(-(((t - S.snap - 0.05) / 0.1) ** 2)); // giật mình khi nó đớp
  const roll = 0.4 * Math.sin(t * 1.1) + 1.2 * stand * Math.sin(t * 3);
  return { pos: P(x, y, h), yaw: -yaw, pitch, roll };
};
const camAt5 = (t: number) => {
  const S = STL5;
  const breath = 0.003 * Math.sin(t * 2.6);
  const held = t > S.chestA && t < S.backB ? 0.2 : 1; // nín thở
  // vị trí: ghế → đứng → lùi 5 bước (mỗi bước 0,45 s, kết thúc đúng lúc thì thầm số) → nằm sấp
  const st = [S.standB, S.s1, S.s2, S.s3, S.s4, S.s5];
  let px = SEAT.x, py = SEAT.y + 0.06, bob = 0;
  const kStand = smooth(t, S.standA, S.standB);
  py = lerp(py, STEPS5[0][1], kStand); px = lerp(px, STEPS5[0][0], kStand);
  for (let i = 1; i < 6; i++) {
    const k = smooth(t, st[i] - 0.45, st[i]);
    px = lerp(px, STEPS5[i][0], k); py = lerp(py, STEPS5[i][1], k);
    bob += 0.035 * Math.sin(Math.PI * clamp01((t - st[i] + 0.45) / 0.45));
  }
  const kp = smooth(t, S.proneA, S.proneB);
  px = lerp(px, PRONE5.x, kp); py = lerp(py, PRONE5.y, kp);
  let h = lerp(SEAT.eye, 1.62, kStand) - bob + breath * held;
  h = lerp(h, 0.95, smooth(t, S.proneA, S.proneA + 0.6)); // quỳ
  h = lerp(h, PRONE5.eye, smooth(t, S.proneA + 0.6, S.proneB)); // nằm sấp
  const [sx, sy] = scarePos(t);
  const yawSc = (Math.atan2(sx - px, sy - py) * 180) / Math.PI;
  let yaw = (Math.atan2(SC4.x - (SEAT.x), SC4.y - (SEAT.y + 0.06)) * 180) / Math.PI; // khung đầu = cuối Phần 4
  yaw = lerp(yaw, 174, smooth(t, S.turnA, S.turnB) * (1 - smooth(t, S.faceA, S.faceB))); // liếc ra sau, qua vách kính sau
  yaw = lerp(yaw, yawSc + 6, smooth(t, S.faceA, S.faceB)); // lùi mà mắt vẫn dán vào nó
  let pitch = 0.5 + breath * 30 * held;
  pitch = lerp(pitch, -14, smooth(t, S.phoneA, S.phoneB) * (1 - smooth(t, S.chestB, S.backB))); // nhìn màn hình rồi nhìn hai tay ép điện thoại
  pitch = lerp(pitch, -12, smooth(t, S.chestA, S.chestB) * (1 - smooth(t, S.backA, S.backB)));
  pitch = lerp(pitch, -5, smooth(t, S.turnA, S.turnB) * (1 - smooth(t, S.faceA, S.faceB)));
  pitch = lerp(pitch, 6, smooth(t, S.proneA + 0.6, S.proneB)); // nằm sấp: ngước lên một chút
  pitch -= bob * 20;
  const roll = 0.4 * Math.sin(t * 1.1) + bob * 25 * Math.sin(t * 4) + 3 * smooth(t, S.proneA + 0.6, S.proneB);
  return { pos: P(px, py, h), yaw: -yaw, pitch, roll };
};
const camAt6 = (t: number) => {
  const S = STL6, T = t + 30.4; // T: nối pha nhịp thở/lắc của Phần 5
  const px = PRONE5.x, py = PRONE5.y, eye = PRONE5.eye;
  const held = t > S.silence && t < S.crash + 0.6 ? 0.15 : 1;
  const breath = 0.003 * Math.sin(T * 2.6) * held;
  const [sx, sy] = scarePos(t);
  const d = Math.hypot(sx - px, sy - py);
  const yawSc = (Math.atan2(sx - px, sy - py) * 180) / Math.PI;
  // khung đầu = cuối Phần 5: yaw = hướng nó + 6°, pitch 6°
  const yaw0 = (Math.atan2(ROAD5.x1 - px, ROAD5.y1 - py) * 180) / Math.PI + 6;
  // ngước theo đầu nó (đỉnh đầu = 3 m + độ vươn), giữ ~0,9 m dưới đỉnh đầu ở giữa khung
  const headPitch = (Math.atan2(3.0 + grow6(t) - 0.9 - eye, d) * 180) / Math.PI;
  let yaw = lerp(yaw0, yawSc + 4, smooth(t, 0.3, 1.6));
  let pitch = lerp(6, headPitch, smooth(t, 0.8, 2.2));
  // sau khi thụt xuống: mắt bám theo nó tới góc nhà chờ rồi cúi nhìn túi áo đang sáng (phải, dưới)
  const kLook = smooth(t, S.lookA, S.lookB), kPh = smooth(t, S.phoneA - 0.2, S.phoneB), kPr = smooth(t, S.pressA, S.pressB), kFeet = smooth(t, S.feetA, S.feetB);
  if (t > S.walkA) yaw = lerp(yaw, Math.min(yawSc + 4, 100), 1);
  yaw = lerp(yaw, 112, kLook); pitch = lerp(pitch, -34, kLook);
  yaw = lerp(yaw, 78, kPh); pitch = lerp(pitch, -14, kPh); // nhìn màn hình
  pitch = lerp(pitch, -30, kPr); // hai tay ấn úp xuống bùn
  const yawFeet = (Math.atan2(FEET6.x - px, FEET6.y - py) * 180) / Math.PI;
  yaw = lerp(yaw, yawFeet - 4, kFeet); pitch = lerp(pitch, -16, kFeet); // hé mắt sang phải: chân nó
  pitch += breath * 30 - 1.2 * Math.exp(-(((t - S.crash - 0.05) / 0.12) ** 2)); // giật mình lúc choang
  const roll = 0.4 * Math.sin(T * 1.1) + 3 - 1.5 * kFeet;
  return { pos: P(px, py, eye + breath), yaw: -yaw, pitch, roll };
};
const camAt7 = (t: number) => {
  const S = STL7, T = t + 31.8 + 30.4;
  const breath = 0.003 * Math.sin(T * 2.6);
  // khung đầu = cuối Phần 6: nằm sấp, nhìn chân nó (yaw = hướng FEET6 − 4°, pitch −16°, roll 1,5°)
  const yawFeet = (Math.atan2(FEET6.x - PRONE5.x, FEET6.y - PRONE5.y) * 180) / Math.PI - 4;
  let px = PRONE5.x, py = PRONE5.y, h = PRONE5.eye;
  const [sx, sy] = scarePos(t);
  const bear = (x: number, y: number) => (Math.atan2(x - px, y - py) * 180) / Math.PI;
  const hSc = 3.0 + 1.5 * smooth(t, S.growA, S.growB);
  // 0–7,6: nằm, mắt bám theo nó bước qua sát mặt ra đường (ngước lên theo thân cao)
  let yaw = lerp(yawFeet, bear(sx, sy), smooth(t, S.turnA, S.walkA + 0.4));
  const dSc = Math.max(0.6, Math.hypot(sx - px, sy - py));
  let pitch = lerp(-16, Math.min(48, (Math.atan2(hSc * 0.62 - h, dSc) * 180) / Math.PI), smooth(t, S.turnA, S.walkA + 0.6));
  // bật dậy
  const kSt = smooth(t, S.standA, S.standB);
  h = lerp(h, 1.62, kSt); pitch = lerp(pitch, 4, kSt);
  // chạy ra lề về phía xe (bước 2,8/s, nhún)
  const kRun = smooth(t, S.runA, S.runB);
  px = lerp(px, RUN7.x, kRun); py = lerp(py, RUN7.y, kRun);
  const running = t > S.runA && t < S.runB ? Math.sin(Math.PI * clamp01((t - S.runA) / (S.runB - S.runA))) : 0;
  const ph = t * 2 * Math.PI * 2.8;
  const bob = running * 0.05 * Math.abs(Math.sin(ph / 2)), sway = running * 0.03 * Math.sin(ph / 2);
  const carNow: [number, number] = [carX7(t) + 2.2, CAR7.cy];
  yaw = lerp(yaw, bear(carNow[0], carNow[1]), smooth(t, S.runA - 0.4, S.runA + 0.5));
  // đi tới cửa phụ, nhìn tay nắm; mở cửa; chui vào ngồi; nhìn bố; theo tiếng cào; nhìn nó bỏ đi qua kính lái
  const kW = smooth(t, S.doorWalkA, S.doorWalkB);
  px = lerp(px, DOORSTAND7.x, kW); py = lerp(py, DOORSTAND7.y, kW);
  const handle = carL2P(-0.88, 0.05);
  yaw = lerp(yaw, bear(DOORSTAND7.x - 1, DOORSTAND7.y + 0.3), kW * (1 - smooth(t, S.doorWalkB - 0.6, S.doorWalkB)));
  yaw = lerp(yaw, bear(handle[0], handle[1]) + 8, smooth(t, S.doorWalkB - 0.6, S.doorWalkB));
  pitch = lerp(pitch, -24, smooth(t, S.doorWalkB - 0.6, S.doorWalkB));
  pitch = lerp(pitch, -6, smooth(t, S.openA, S.openB));
  const kIn = smooth(t, S.inA, S.inB);
  if (t > S.inA) { const [ix, iy] = along(IN7, kIn); px = ix; py = iy; }
  h = lerp(h, 1.25, smooth(t, S.inA, S.inA + 0.5)); h = lerp(h, SEAT7.eye, smooth(t, S.inB - 0.5, S.inB));
  yaw = lerp(yaw, 95, kIn); pitch = lerp(pitch, -4, kIn);
  yaw = lerp(yaw, 125, smooth(t, S.closeA - 0.1, S.closeA + 0.3) * (1 - smooth(t, S.closeB, S.closeB + 0.4))); // liếc cánh cửa đóng lại
  const [dx, dy] = carL2P(0.38, -0.25);
  yaw = lerp(yaw, bear(dx, dy) + 4, smooth(t, S.dadA, S.dadB)); pitch = lerp(pitch, -2, smooth(t, S.dadA, S.dadB));
  yaw = lerp(yaw, 55, smooth(t, S.scrapeA - 0.3, S.scrapeA + 0.6) * (1 - smooth(t, S.scrapeA + 1.2, S.scrapeB - 0.3))); // tiếng cào ở mũi xe
  yaw = lerp(yaw, bear(sx, sy) + 3, smooth(t, S.leaveA + 0.2, S.leaveA + 1.4)); pitch = lerp(pitch, 2, smooth(t, S.leaveA, S.leaveA + 1.4));
  pitch += -bob * 25 + breath * 30;
  const roll = lerp(1.5, 0, smooth(t, S.standA, S.standB)) + 0.4 * Math.sin(T * 1.1) + sway * 50;
  return { pos: P(px + sway * 0.3, py, h - bob + breath), yaw: -yaw, pitch, roll };
};
const camAt8 = (t: number) => {
  const S = STL8, T = t + 30.2 + 31.8 + 30.4;
  const breath = 0.003 * Math.sin(T * 2.6);
  // khung đầu = cuối Phần 7: ghế phụ, yaw = hướng bù nhìn (đang bỏ đi theo PATH7C) + 3°, pitch 2°
  const e7 = (() => { const [x, y] = along(PATH7C, (STL7.dur - STL7.leaveA) / 12); return (Math.atan2(x - SEAT7.x, y - SEAT7.y) * 180) / Math.PI + 3; })();
  const c = carPose(t), carYaw = (Math.atan2(c.hx, c.hy) * 180) / Math.PI;
  let [px, py] = carLocal(t, -0.38, -0.25 + (SEAT7.x - (CAR7.cx - 0.25))); let h = SEAT7.eye;
  let yaw = carYaw + (e7 - 90) * (1 - smooth(t, 0.4, 2.0)), pitch = 2;
  const bear = (x: number, y: number) => (Math.atan2(x - px, y - py) * 180) / Math.PI;
  pitch = lerp(pitch, -52, smooth(t, S.footA, S.cut - 0.3)); // cúi nhìn khoang chân tối (chuyển cảnh nằm ở đây)
  pitch = lerp(pitch, -3, smooth(t, S.upA, S.upB));
  yaw += -18 * smooth(t, S.upA, S.upB) * (1 - smooth(t, S.park - 0.8, S.park)); // liếc mái hiên, cửa sổ tối
  // mở cửa (nhìn sang phải), xuống xe, lên hiên, vào hành lang, tới cửa phòng
  yaw = lerp(yaw, carYaw + 70, smooth(t, S.pushA - 0.3, S.pushA + 0.2));
  pitch = lerp(pitch, -10, smooth(t, S.pushA - 0.3, S.pushA + 0.2) * (1 - smooth(t, S.outA, S.outA + 0.6)));
  const kOut = smooth(t, S.outA, S.outB);
  if (t > S.outA) { [px, py] = along(OUT8, kOut); h = lerp(SEAT7.eye, 1.62, smooth(t, S.outA + 0.3, S.outB)); }
  if (t > S.walkA) { [px, py] = along(WALK8, smooth(t, S.walkA, S.walkB)); h = 1.62; }
  const fl = 0.15 * smooth(t, S.walkA - 0.1, S.walkA + 0.3); // bước lên sàn hiên/nhà cao 0,15 m
  const walking = (t > S.outA + 0.3 && t < S.walkB) || (t > S.winA && t < S.winB) || (t > S.rushA && t < S.rushB) || (t > S.win2A && t < S.win2B);
  const bob = walking ? 0.03 * Math.abs(Math.sin(t * Math.PI * 2.0)) : 0;
  yaw = lerp(yaw, bear(97.6, 31.5), smooth(t, S.outA + 0.6, S.outB));
  yaw = lerp(yaw, 2, smooth(t, S.walkA, S.walkA + 0.6)); // dọc hành lang về Bắc
  yaw = lerp(yaw, 75, smooth(t, S.walkB - 0.7, S.walkB)); // quẹo vào cửa phòng
  // bật công tắc: liếc trái về tường cạnh cửa
  yaw = lerp(yaw, -20, smooth(t, S.switchA - 0.2, S.switchA + 0.3)); pitch = lerp(pitch, -8, smooth(t, S.switchA - 0.2, S.switchA + 0.3));
  if (t > S.winA) [px, py] = along(TOWIN8, smooth(t, S.winA, S.winB));
  yaw = lerp(yaw, 2, smooth(t, S.winA, S.winA + 0.9)); pitch = lerp(pitch, -2, smooth(t, S.winA, S.winA + 0.9));
  // nhìn nó ngoài vườn (sát kính)
  if (t > S.rushA) { [px, py] = along(RUSH8, smooth(t, S.rushA, S.rushB)); }
  yaw = lerp(yaw, -150, smooth(t, S.rushA, S.rushA + 0.6)); // quay phắt về công tắc
  yaw = lerp(yaw, bear(SWITCH8.x, SWITCH8.y) - 10, smooth(t, S.rushB - 0.6, S.rushB)); pitch = lerp(pitch, -6, smooth(t, S.rushB - 0.6, S.rushB));
  // tối: quay lại cửa sổ, đi lại gần
  yaw = lerp(yaw, bear(100.25, 37.0), smooth(t, S.backA, S.backB)); pitch = lerp(pitch, -1, smooth(t, S.backA, S.backB));
  if (t > S.win2A) [px, py] = along(BACK8, smooth(t, S.win2A, S.win2B));
  if (t > S.win2A) yaw = lerp(yaw, 0, smooth(t, S.win2A, S.win2B));
  pitch = lerp(pitch, -24, smooth(t, S.phoneA, S.phoneB)); // đọc tin nhắn
  pitch = lerp(pitch, 1, smooth(t, S.eyesA, S.knock - 0.05)); // ngẩng lên
  pitch -= 1.8 * Math.exp(-(((t - S.knock - 0.06) / 0.1) ** 2));
  pitch += breath * 30 - bob * 20;
  const roll = 0.4 * Math.sin(T * 1.1);
  return { pos: P(px, py, h + fl - bob + breath), yaw: -yaw, pitch, roll };
};
const camAt = (t: number) => PART === 8 ? camAt8(t) : PART === 7 ? camAt7(t) : PART === 6 ? camAt6(t) : PART === 5 ? camAt5(t) : PART === 4 ? camAt4(t) : PART === 3 ? camAt3(t) : PART === 2 ? camAt2(t) : camAt1(t);
const camAt1 = (t: number) => {
  // G01: chạy 15 m trên lề sỏi (12 → 27), chậm dần, dừng ở 3,0 s
  const run = smooth(t, 0, STL.stop);
  const runX = lerp(12, 27, 1 - Math.pow(1 - clamp01(t / STL.stop), 1.6));
  const moving = t < STL.stop ? 1 - 0.7 * run : 0;
  const ph = t * 2 * Math.PI * 2.6; // 2,6 bước/s
  const bob = moving * 0.05 * Math.abs(Math.sin(ph / 2));
  const sway = moving * 0.03 * Math.sin(ph / 2);
  // thở dốc sau khi chạy, nhỏ dần
  const pant = (t > STL.stop - 0.4 ? 1 : 0) * 0.012 * Math.sin(t * 9) * (1 - smooth(t, 4, 9)) + 0.004 * Math.sin(t * 2.2);
  const step = smooth(t, STL.stepA, STL.stepB);
  const x = lerp(runX, 27.45, step), y = lerp(lerp(19.2, 18.95, run), 18.5, step);
  // yaw plan (độ, 0 = Bắc, 90 = Đông), chỉ quay trái liên tục: 90 → -30 (G02) → -193 (cột trạm, G03) → -313 (biển ELLERBY) → -355 (bù nhìn, G04)
  let yaw = 90 + 3 * Math.sin(t * 1.7) * moving;
  yaw = lerp(yaw, -30, smooth(t, STL.lookA, STL.lookB));
  yaw = lerp(yaw, -193, smooth(t, STL.poleA, STL.poleB));
  yaw = lerp(yaw, -313, smooth(t, STL.signA, STL.signB));
  yaw = lerp(yaw, -355, smooth(t, STL.fieldA, STL.fieldB));
  let pitch = -2 - bob * 25 + pant * 30;
  pitch = lerp(pitch, -14, smooth(t, STL.poleA + 0.3, STL.poleB + 0.2) * (1 - smooth(t, STL.traceB, STL.traceB + 0.6)));
  pitch = lerp(pitch, -22, smooth(t, STL.phoneA, STL.phoneA + 0.4) * (1 - smooth(t, STL.dial + 0.2, STL.ear)));
  const roll = sway * 50 + 0.5 * Math.sin(t * 1.3) - 4 * smooth(t, STL.dial, STL.ear);
  return { pos: P(x + sway * 0.3, y, 1.65 - bob + pant), yaw: -yaw, pitch, roll };
};

let ZOOM = 0; // chỉ để kiểm tra: phóng to vào bù nhìn
const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.15 * exposure3(t);
    gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.fog = new THREE.FogExp2(0x1a2333, 0.006);
    scene.background = new THREE.Color(0x0a0f18);
    const { pos, yaw, pitch, roll } = camAt(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.rotation.order = "YXZ";
    cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 400;
    if (ZOOM) { cam.fov = VFOV / ZOOM; cam.lookAt(...P(SCARECROW.x, SCARECROW.y, 1.6)); }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- tài nguyên
type Assets = { scare: THREE.Group; trees: THREE.BufferGeometry[]; stand: THREE.Group; light: THREE.Group; mill: THREE.Group; body: THREE.Group; phone: THREE.Group; car?: THREE.Group };
const loadFbx = (file: string) => new Promise<THREE.Group>((res, rej) => { let g: THREE.Group | null = null; const mgr = new THREE.LoadingManager(() => res(g!)); mgr.onError = (u) => console.warn("thiếu file", u); new FBXLoader(mgr).load(staticFile(file), (x) => { g = x; }, undefined, rej); });
const useAssets = () => {
  const [obj, setObj] = useState<Assets | null>(null);
  const [handle] = useState(() => delayRender("scarecrow assets", { timeoutInMilliseconds: 600000 }));
  useEffect(() => {
    (async () => {
      const g = await new GLTFLoader().loadAsync(staticFile("scarecrow/scarecrow.glb"));
      g.scene.userData.anims = g.animations;
      const trees = [await loadTreeBin("mile14/tree1.bin"), await loadTreeBin("mile14/tree2.bin")];
      const stand = await loadFbx("scarecrow/bus_stand.fbx");
      const light = await loadFbx("scarecrow/streetlight.fbx");
      const mill = await new OBJLoader().loadAsync(staticFile("scarecrow/windmill.obj"));
      const mtex = await new THREE.TextureLoader().loadAsync(staticFile("scarecrow/windmill.jpg")); mtex.colorSpace = THREE.SRGBColorSpace;
      mill.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = solid(new THREE.MeshStandardMaterial({ map: mtex, roughness: 0.95, side: THREE.DoubleSide })); });
      const body = await loadFbx("mile14/talk-c.fbx");
      const phone = await loadFbx("scarecrow/phone.fbx");
      const car = PART === 3 || PART === 4 || PART >= 7 ? await loadFbx("scarecrow/car.fbx") : undefined; // xe sedan cũ của Mile 14 (car.fbx), Phần 3–4
      setObj({ scare: g.scene, trees, stand, light, mill, body, phone, car });
    })().catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
  useEffect(() => { if (obj) setTimeout(() => continueRender(handle), 1200); }, [obj, handle]);
  return obj;
};
const solid = (m: THREE.MeshStandardMaterial) => { m.transparent = false; m.opacity = 1; m.depthWrite = true; return m; };

// ---------------------------------------------------------------- mặt đất: đường, lề sỏi, mương, cánh đồng, dốc cỏ
const Ground: React.FC = () => {
  const asphalt = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = "#2a2a2b"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { const v = 30 + rnd(i) * 40; c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(rnd(i + 1) * 512, rnd(i + 2) * 512, 2, 2); }
    c.strokeStyle = "rgba(15,15,15,.6)"; c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(rnd(k + 40) * 512, 0); c.bezierCurveTo(rnd(k + 41) * 512, 200, rnd(k + 42) * 512, 300, rnd(k + 43) * 512, 512); c.stroke(); }
  }), []);
  const gravel = useMemo(() => canvasTex(256, 256, (c) => {
    c.fillStyle = "#4a4640"; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) { const v = 50 + rnd(i + 9) * 70; c.fillStyle = `rgb(${v},${v - 4},${v - 9})`; c.beginPath(); c.arc(rnd(i + 3) * 256, rnd(i + 4) * 256, 1 + rnd(i + 5) * 2, 0, 7); c.fill(); }
  }), []);
  const field = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = "#5b5030"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) { const v = rnd(i + 7); c.strokeStyle = `rgba(${120 + v * 60},${100 + v * 50},${50 + v * 20},.5)`; const x = rnd(i + 8) * 512, y = rnd(i + 9) * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd(i) - 0.5) * 4, y - 3 - v * 5); c.stroke(); }
    for (let r = 0; r < 512; r += 16) { c.fillStyle = "rgba(30,25,12,.25)"; c.fillRect(0, r, 512, 5); } // hàng gặt
  }), []);
  [asphalt, gravel, field].forEach((tx) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; });
  const aMat = useMemo(() => { const tx = asphalt.clone(); tx.repeat.set(30, 3); tx.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.92 }); }, [asphalt]);
  const gMat = useMemo(() => { const tx = gravel.clone(); tx.repeat.set(80, 2); tx.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: tx, roughness: 1 }); }, [gravel]);
  const fMat = useMemo(() => { const tx = field.clone(); tx.repeat.set(40, 40); tx.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: tx, roughness: 1, color: "#9a9080" }); }, [field]);
  const grassMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3d4426", roughness: 1 }), []);
  return (
    <group>
      {/* cánh đồng (Bắc) + đất phía Nam, rất rộng */}
      <mesh material={fMat} rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.02, -150]}><planeGeometry args={[500, 260]} /></mesh>
      <mesh material={grassMat} rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.02, 80]}><planeGeometry args={[500, 200]} /></mesh>
      {/* đường nhựa */}
      <mesh material={aMat} rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.0, -(ROAD.y0 + ROAD.y1) / 2]} receiveShadow><planeGeometry args={[400, ROAD.y1 - ROAD.y0]} /></mesh>
      {/* vạch trắng mép đường (mờ, cũ) */}
      {[ROAD.y0 + 0.25, ROAD.y1 - 0.25].map((y) => (
        <mesh key={y} rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.004, -y]}><planeGeometry args={[400, 0.1]} /><meshStandardMaterial color="#8c8a82" roughness={0.8} /></mesh>
      ))}
      {/* lề sỏi Nam */}
      <mesh material={gMat} rotation={[-Math.PI / 2, 0, 0]} position={[30, 0.03, -19.25]} receiveShadow><planeGeometry args={[400, 1.5]} /></mesh>
      {/* nền bê tông nhà chờ */}
      <mesh position={P(30.5, 16.6, 0.04)} receiveShadow><boxGeometry args={[5.2, 0.08, 3.0]} /><meshStandardMaterial color="#6d6a64" roughness={0.95} /></mesh>
      {/* mương cạn Bắc: dải tối */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.01, -27.25]}><planeGeometry args={[400, 1.5]} /><meshStandardMaterial color="#26281a" roughness={1} /></mesh>
    </group>
  );
};

// cỏ khô cao thành bụi dọc mương + quanh nhà chờ (instanced)
const Tufts: React.FC = () => {
  // một bụi = 7 lá cỏ mảnh toả ra, nghiêng ngẫu nhiên
  const geo = useMemo(() => mergeGeometries(Array.from({ length: 7 }, (_, k) => {
    const b = new THREE.ConeGeometry(0.012, 0.5 + 0.25 * rnd(k + 70), 3, 1, true); b.translate(0, 0.25, 0);
    b.rotateZ((rnd(k + 80) - 0.5) * 0.9); b.rotateY((k / 7) * Math.PI * 2); b.translate(Math.cos(k) * 0.05, 0, Math.sin(k) * 0.05);
    return b;
  }))!, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3f3a25", roughness: 1, side: THREE.DoubleSide }), []);
  const mesh = useMemo(() => {
    const pts: V3[] = [];
    for (let i = 0; i < 6000; i++) {
      const x = -40 + rnd(i) * 140;
      const band = rnd(i + 3);
      const y = band < 0.6 ? 26.6 + rnd(i + 5) * 2.2 : 10.5 + rnd(i + 6) * 4.8;
      if (y > 15 && y < 17.4 && x > 27.6 && x < 34) continue;
      pts.push(P(x, y, 0));
    }
    const m = new THREE.InstancedMesh(geo, mat, pts.length);
    const M = new THREE.Matrix4();
    pts.forEach((p, i) => { const s = 0.6 + rnd(i + 11) * 0.9; M.compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i + 21) * 0.5 - 0.25, rnd(i) * 6, (rnd(i + 2) - 0.5) * 0.6)), new THREE.Vector3(s, s * (0.8 + rnd(i + 4)), s)); m.setMatrixAt(i, M); });
    return m;
  }, [geo, mat]);
  return <primitive object={mesh} />;
};

// rừng thông: cây thật (bin) gần + cây nón xa (instanced)
const Forest: React.FC<{ trees: THREE.BufferGeometry[] }> = ({ trees }) => {
  const mats = useMemo(() => [new THREE.MeshStandardMaterial({ color: "#3a3029", roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: "#25331f", roughness: 0.9, side: THREE.DoubleSide })], []);
  const near = useMemo(() => {
    const out: { x: number; y: number; h: number; m: number; yaw: number }[] = [];
    for (let i = 0; i < 46; i++) { const x = 4 + rnd(i + 200) * 56; const y = 1.5 + rnd(i + 300) * 7.5; out.push({ x, y, h: 0.9 + rnd(i) * 0.5, m: i % 2, yaw: rnd(i + 9) * 6 }); }
    return out;
  }, []);
  const cones = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.15, 0.28, 1, 6); trunk.translate(0, 0.5, 0);
    const cone = new THREE.ConeGeometry(1, 1, 8); cone.translate(0, 0.5, 0);
    const tM = new THREE.MeshStandardMaterial({ color: "#2b231d", roughness: 1 });
    const nM = new THREE.MeshStandardMaterial({ color: "#121c14", roughness: 0.95 });
    const spots: { x: number; y: number; h: number }[] = [];
    // rừng Nam (sau nhà chờ), rừng Bắc (bìa cánh đồng, y 112–170), rừng quanh khúc cua Đông (x 56–120)
    for (let i = 0; i < 900; i++) spots.push({ x: -80 + rnd(i + 1000) * 220, y: -60 + rnd(i + 2000) * 60, h: 16 + rnd(i + 3000) * 14 });
    for (let i = 0; i < 1100; i++) spots.push({ x: -120 + rnd(i + 4000) * 280, y: 86 + rnd(i + 5000) * 80, h: 15 + rnd(i + 6000) * 15 });
    for (let i = 0; i < 260; i++) spots.push({ x: 58 + rnd(i + 7000) * 70, y: -20 + rnd(i + 8000) * 38.5, h: 15 + rnd(i + 9000) * 12 });
    const ok = spots.filter((s) => !(s.y > 9.5 && s.y < 85) && !(s.x > 56 && s.y > 17 && s.y < 29 && s.x < 70));
    const T = new THREE.InstancedMesh(trunk, tM, ok.length), N = new THREE.InstancedMesh(cone, nM, ok.length * 3);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion();
    ok.forEach((s, i) => {
      const [wx, , wz] = P(s.x, s.y);
      M.compose(new THREE.Vector3(wx, 0, wz), q, new THREE.Vector3(1, s.h, 1)); T.setMatrixAt(i, M);
      for (let k = 0; k < 3; k++) { const r = (2.4 - k * 0.6) * (0.8 + rnd(i + k) * 0.4); M.compose(new THREE.Vector3(wx, s.h * (0.22 + k * 0.24), wz), q, new THREE.Vector3(r, s.h * 0.42, r)); N.setMatrixAt(i * 3 + k, M); }
    });
    return [T, N];
  }, []);
  return (
    <group>
      {near.map((tr, i) => <mesh key={i} geometry={trees[tr.m]} material={mats} position={P(tr.x, tr.y)} rotation={[0, tr.yaw, 0]} scale={tr.h} />)}
      {cones.map((m, i) => <primitive key={i} object={m} />)}
    </group>
  );
};

// ---------------------------------------------------------------- nhà chờ kính, cột đèn, cột trạm, biển ELLERBY
// Bus_Stand.fbx (chủ kênh gửi): đơn vị cm, dài 4,84 m theo z cục bộ, mặt mở hướng +x cục bộ → xoay 90° để mặt mở nhìn ra đường (Bắc).
// File không có kính → thêm vách kính (mesh riêng) ở lưng và hai hông: "hộp kính" của truyện.
const Shelter: React.FC<{ src: THREE.Group }> = ({ src }) => {
  const obj = useMemo(() => {
    const g = src.clone(true);
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true; m.visible = true;
      const mats = ([] as THREE.Material[]).concat(m.material).map((x) => {
        const p = x as THREE.MeshPhongMaterial;
        const st = new THREE.MeshStandardMaterial({ map: p.map ?? null, color: p.map ? "#ffffff" : "#3c4a44", roughness: 0.7, metalness: p.map ? 0.05 : 0.5, side: THREE.DoubleSide });
        if (st.map) st.map.colorSpace = THREE.SRGBColorSpace;
        return solid(st);
      });
      m.material = mats.length === 1 ? mats[0] : mats;
    });
    g.scale.setScalar(0.01);
    g.rotation.y = Math.PI / 2;
    g.position.set(30.5, 0.08, -16.65);
    return g;
  }, [src]);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#c4d2d8", roughness: 0.12, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }), []);
  return (
    <group>
      <primitive object={obj} />
      <mesh material={glass} position={P(30.5, 15.73, 1.1)}><planeGeometry args={[4.15, 1.8]} /></mesh>
      {[28.43, 32.57].map((x) => <mesh key={x} material={glass} position={P(x, 16.05, 1.0)} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.05, 1.6]} /></mesh>)}
      <mesh position={P(33.4, 16.4, 0.45)}><cylinderGeometry args={[0.24, 0.24, 0.9, 14]} /><meshStandardMaterial color="#2c3a2d" roughness={0.7} /></mesh>
    </group>
  );
};

const timetableTex = () => canvasTex(256, 384, (c) => {
  c.fillStyle = "#f1efe8"; c.fillRect(0, 0, 256, 384);
  c.fillStyle = "#1f5f3a"; c.fillRect(0, 0, 256, 56);
  c.fillStyle = "#fff"; c.font = "bold 26px DejaVu Sans"; c.fillText("ROUTE 47", 14, 26); c.font = "15px DejaVu Sans"; c.fillText("Lindenhof → Ellerby", 14, 47);
  c.fillStyle = "#222"; c.font = "bold 17px DejaVu Sans Mono";
  const rows = [["5", "12"], ["6", "12  42"], ["7", "12  42"], ["8", "42"], ["…", ""], ["21", "41"], ["22", "41"], ["23", "41"]];
  rows.forEach(([h, m], i) => { const y = 88 + i * 34; c.fillText(h.padStart(2, " "), 16, y); c.fillText(m, 70, y); c.fillStyle = "#ccc"; c.fillRect(10, y + 9, 236, 1); c.fillStyle = "#222"; });
  c.fillStyle = "#555"; c.font = "13px DejaVu Sans"; c.fillText("AM 5–11 · PM 9–11  ·  LAST BUS 11:41 PM", 12, 370);
});
const StopPole: React.FC = () => {
  const tt = useMemo(timetableTex, []);
  const sign = useMemo(() => canvasTex(256, 256, (c) => {
    c.fillStyle = "#1f5f3a"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#fff"; c.beginPath(); c.arc(128, 92, 62, 0, 7); c.fill();
    c.fillStyle = "#1f5f3a"; c.font = "bold 84px DejaVu Sans"; c.textAlign = "center"; c.fillText("B", 128, 122);
    c.fillStyle = "#fff"; c.font = "bold 22px DejaVu Sans"; c.fillText("BENTON COUNTY", 128, 192); c.fillText("TRANSIT · 47", 128, 222);
  }), []);
  const metal = useMemo(() => solid(new THREE.MeshStandardMaterial({ color: "#8a8f93", metalness: 0.7, roughness: 0.4 })), []);
  return (
    <group position={P(POLE.x, POLE.y)}>
      <mesh material={metal} position={[0, 1.3, 0]}><cylinderGeometry args={[0.04, 0.04, 2.6, 10]} /></mesh>
      <mesh position={[0, 2.35, -0.03]}><boxGeometry args={[0.48, 0.48, 0.02]} /><meshStandardMaterial map={sign} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      {/* bảng giờ: mặt hướng Bắc (−z cảnh) → đọc được khi đứng ở lề đường nhìn Nam */}
      <mesh position={[0, 1.52, -0.05]} rotation={[0, Math.PI, 0]}><boxGeometry args={[0.24, 0.36, 0.012]} /><meshStandardMaterial map={tt} roughness={0.35} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};
const Ellerby: React.FC = () => {
  const tex = useMemo(() => canvasTex(512, 160, (c) => {
    c.fillStyle = "#e7b51f"; c.beginPath(); c.moveTo(0, 0); c.lineTo(430, 0); c.lineTo(512, 80); c.lineTo(430, 160); c.lineTo(0, 160); c.fill();
    c.fillStyle = "#1c1a16"; c.font = "bold 64px DejaVu Sans"; c.fillText("ELLERBY", 24, 104); c.fillText("7", 400, 104);
  }), []);
  return (
    <group position={P(SIGN.x, SIGN.y)}>
      <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.035, 0.035, 2.2, 8]} /><meshStandardMaterial color="#6f7377" metalness={0.6} roughness={0.5} /></mesh>
      {/* mặt biển hướng Nam (+z cảnh) về phía nhà chờ */}
      <mesh position={[0.3, 2.0, 0.04]}><boxGeometry args={[1.1, 0.34, 0.02]} /><meshStandardMaterial map={tex} roughness={0.5} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

// cột đèn natri: cột + cần vươn ra đường + chao đèn phát sáng + đèn chiếu cam
const Lamp: React.FC<{ t: number; src: THREE.Group }> = ({ t, src }) => {
  const obj = useMemo(() => {
    const g = src.clone(true);
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.material = solid(new THREE.MeshStandardMaterial({ color: "#5d6266", metalness: 0.75, roughness: 0.42 })); } });
    g.scale.setScalar(LAMP.h / 2270); // file: cột cao 2270 đơn vị, cần vươn 1072 về −z → cột 6,5 m, cần 3,07 m
    g.position.set(...P(LAMP.x, LAMP.y, 0));
    return g;
  }, [src]);
  const flick = PART === 3 && t > STL3.flick && t < STL3.flick + 0.15 ? 0.08 : 1 - 0.06 * (Math.sin(t * 50) > 0.96 ? 1 : 0); // rè rè, chớp rất nhẹ; Phần 3: chập chờn tắt 0,15 s
  const on6 = lampOn6(t) ? 1 : 0; // Phần 6: đèn vỡ → tắt thật (không phủ lớp đen)
  const head = P(LAMP.x, LAMP.headY, LAMP.headH);
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(...P(LAMP.x - 0.8, 17.6, 0)); return o; }, []);
  return (
    <group>
      <primitive object={obj} />
      <mesh position={[head[0], head[1] - 0.02, head[2]]}><boxGeometry args={[0.3, 0.03, 0.5]} /><meshBasicMaterial color={on6 ? new THREE.Color("#ffb45a").multiplyScalar(2.2 * flick) : new THREE.Color("#1a1612")} toneMapped={false} /></mesh>
      {PART === 6 && <Shards t={t} />}
      <primitive object={target} />
      <spotLight position={[head[0], head[1] - 0.08, head[2]]} target={target} color="#ff9e45" intensity={260 * flick * on6} distance={26} angle={deg(64)} penumbra={0.55} decay={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <pointLight position={[head[0], head[1] - 0.3, head[2]]} color="#ff9a40" intensity={6 * flick * on6} distance={9} decay={2} />
    </group>
  );
};

// Phần 6: mảnh kính đèn rơi sau cú choang, lấp lánh một nhịp (ánh đèn cuối) rồi tối hẳn, nằm lại trên mặt đường
const Shards: React.FC<{ t: number }> = ({ t }) => {
  const dt = t - STL6.crash; if (dt < 0) return null;
  const head = P(LAMP.x, LAMP.headY, LAMP.headH - 0.05);
  return (
    <group>
      {Array.from({ length: 10 }, (_, i) => {
        const vx = (rnd(i + 70) - 0.5) * 1.6, vz = (rnd(i + 71) - 0.5) * 1.6, vy = rnd(i + 72) * 1.2;
        const tf = (vy + Math.sqrt(vy * vy + 2 * 9.8 * (head[1] - 0.01))) / 9.8; // lúc chạm đất
        const u = Math.min(dt, tf);
        const y = Math.max(0.01, head[1] + vy * u - 4.9 * u * u);
        const sp = dt < tf ? t * (8 + rnd(i) * 6) : 0;
        const glint = Math.max(0, 1 - dt / 0.7) * (0.5 + 0.5 * Math.sin(t * 40 + i));
        return <mesh key={i} position={[head[0] + vx * u, y, head[2] + vz * u]} rotation={[dt < tf ? sp : -Math.PI / 2, sp * 0.7, 0]}><planeGeometry args={[0.05 + rnd(i + 3) * 0.04, 0.03 + rnd(i + 4) * 0.03]} /><meshBasicMaterial color={new THREE.Color("#ffd7a0").multiplyScalar(0.15 + 1.6 * glint)} side={THREE.DoubleSide} toneMapped={false} /></mesh>;
      })}
    </group>
  );
};

// cối xay gió gỗ cổ (Bogdanka, chủ kênh gửi) trên gò cuối cánh đồng, Đông Bắc: bóng đen rùng rợn
const Mill: React.FC<{ src: THREE.Group }> = ({ src }) => {
  const obj = useMemo(() => { const g = src.clone(true); g.position.set(4.5, 1.07, 0); const w = new THREE.Group(); w.add(g); w.scale.setScalar(0.45); w.position.set(...P(62, 82, 0.6)); w.rotation.y = deg(-150); return w; }, [src]);
  return (
    <group>
      <primitive object={obj} />
      <mesh position={P(62, 82, -3.5)} scale={[16, 4.6, 12]}><sphereGeometry args={[1, 20, 10]} /><meshStandardMaterial color="#3a3523" roughness={1} /></mesh>
    </group>
  );
};

// thiêu thân quanh bóng đèn
const Moths: React.FC<{ t: number }> = ({ t }) => {
  const head = P(LAMP.x, LAMP.headY, LAMP.headH - 0.15);
  return (
    <group>
      {lampOn6(t) && Array.from({ length: PART >= 2 ? 14 : 9 }, (_, i) => {
        const a = t * (2.2 + rnd(i) * 2.5) + i * 1.7, r = 0.25 + rnd(i + 4) * 0.45;
        let px = head[0] + Math.cos(a) * r, py = head[1] - 0.1 + Math.sin(a * 1.7) * 0.25, pz = head[2] + Math.sin(a) * r;
        if (PART === 2 && i === 0) { // G06: một con lao thẳng vào kính đèn ("tách") rồi bật ra
          const k = smooth(t, STL2.mothHit - 0.35, STL2.mothHit) * (1 - smooth(t, STL2.mothHit + 0.05, STL2.mothHit + 0.6));
          px = lerp(px, head[0], k); py = lerp(py, head[1] + 0.12, k); pz = lerp(pz, head[2], k);
        }
        if (PART === 4 && i === 1) { // G14: một con bay từ đèn sang mặt bù nhìn rồi bị đớp
          const u = smooth(t, STL4.mothA, STL4.snap);
          if (t > STL4.mothA && t < STL4.snap + 0.02) { const f = P(SC4.x, SC4.y - 0.35, 2.75); px = lerp(px, f[0], u) + 0.15 * Math.sin(t * 17) * (1 - u); py = lerp(py, f[1], u) + 0.12 * Math.sin(t * 23); pz = lerp(pz, f[2], u); }
          else if (t >= STL4.snap + 0.02) return null;
        }
        const sz = PART === 4 && i === 1 ? 0.06 : PART >= 2 ? 0.032 : 0.018;
        return <mesh key={i} position={[px, py, pz]}><sphereGeometry args={[sz, 5, 4]} /><meshBasicMaterial color="#e6d6ae" /></mesh>;
      })}
    </group>
  );
};

// 3 cối xay gió trên đồi Đông Bắc, đèn đỏ nhấp nháy đồng bộ
const Windmills: React.FC<{ t: number }> = ({ t }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7d8590", roughness: 0.6 }), []);
  const on = Math.sin(t * Math.PI * 1.0) > 0.4;
  return (
    <group>
      {[[110, 190], [150, 215], [190, 200]].map(([x, y], i) => {
        const [wx, , wz] = P(x, y); const H = 70;
        return (
          <group key={i} position={[wx, 0, wz]}>
            <mesh material={mat} position={[0, H / 2, 0]}><cylinderGeometry args={[0.9, 1.8, H, 10]} /></mesh>
            <mesh material={mat} position={[0, H, 1.5]}><boxGeometry args={[2.2, 2.2, 6]} /></mesh>
            <group position={[0, H, 4.6]} rotation={[0, 0, t * 0.6 + i * 1.1]}>
              {[0, 1, 2].map((k) => <mesh key={k} material={mat} rotation={[0, 0, (k * 2 * Math.PI) / 3]} position={[0, 0, 0]}><boxGeometry args={[1.2, 0.3, 0.3]} /><mesh material={mat} position={[0, 19, 0]}><boxGeometry args={[1.4, 38, 0.3]} /></mesh></mesh>)}
            </group>
            <mesh position={[0, H + 1.4, 1.5]}><sphereGeometry args={[0.7, 8, 6]} /><meshBasicMaterial color={on ? new THREE.Color("#ff2a2a").multiplyScalar(4) : "#300"} toneMapped={false} /></mesh>
          </group>
        );
      })}
      {/* đồi thấp phía sau */}
      <mesh position={P(150, 230, -40)} scale={[220, 60, 60]}><sphereGeometry args={[1, 24, 12]} /><meshStandardMaterial color="#141a1c" roughness={1} /></mesh>
    </group>
  );
};

// xe buýt: khối đơn giản (chỉ thấy đuôi từ xa), chạy về Đông, cua phải vào rừng ở x≈58
const busAt = (t: number) => {
  const s = 40 + 2 * t + 1.2 * t * t; // m dọc tuyến, tăng tốc; khuất sau khúc cua ~4,5 s
  const x0 = 12 + s; // đầu đuôi xe
  const R = 22, cx = 58;
  if (x0 <= cx) return { x: x0, y: 21.8, yaw: 0 };
  const a = (x0 - cx) / R; // rad cua phải (về Nam)
  return { x: cx + R * Math.sin(a), y: 21.8 - R * (1 - Math.cos(a)), yaw: a };
};
const Bus: React.FC<{ t: number }> = ({ t }) => {
  const b = busAt(t);
  const body = useMemo(() => solid(new THREE.MeshStandardMaterial({ color: "#d8d4cb", roughness: 0.5, metalness: 0.2 })), []);
  const dark = useMemo(() => solid(new THREE.MeshStandardMaterial({ color: "#1a1c1e", roughness: 0.4 })), []);
  const red = new THREE.Color("#ff2418").multiplyScalar(5);
  if (t > 8) return null;
  return (
    <group position={P(b.x, b.y)} rotation={[0, -b.yaw, 0]}>
      {/* thân xe dài 12 m về phía trước (+x) */}
      <mesh material={body} position={[6.2, 1.75, 0]} castShadow><boxGeometry args={[12, 2.9, 2.55]} /></mesh>
      <mesh material={dark} position={[0.18, 2.1, 0]}><boxGeometry args={[0.04, 1.0, 2.2]} /></mesh>
      {[-1.05, 1.05].map((z) => <mesh key={z} position={[0.16, 0.95, z]}><boxGeometry args={[0.04, 0.42, 0.22]} /><meshBasicMaterial color={red} toneMapped={false} /></mesh>)}
      <pointLight position={[-0.4, 0.9, 0]} color="#ff2a1a" intensity={30} distance={14} decay={2} />
      {[1.2, 9.5].map((x) => [-1.2, 1.2].map((z) => <mesh key={`${x}${z}`} position={[x, 0.5, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.3, 14]} /><meshStandardMaterial color="#111" /></mesh>))}
    </group>
  );
};

// ---------------------------------------------------------------- bù nhìn (đứng yên ở bìa rừng, tay dang chữ T như bù nhìn thật)
// xe thứ nhất (Phần 3): car.fbx của Mile 14, sơn lại đỏ sẫm cũ, đèn pha thật + đèn hậu
// Phần 7–8: xe bố (car.fbx, màu xanh xám đậm để khác hai chiếc xe ở Phần 3–4). Mũi xe +z cục bộ, cửa phụ phía −x tách riêng (bản lề trước, như Mile 14 C22).
const PASS_DOOR7 = { x0: -1.3, x1: -0.6, y0: 0.45, y1: 1.45, z0: -0.12, z1: 1.13, hx: -0.83, hz: 1.1 };
const doorM7 = (a: number) => new THREE.Matrix4().makeTranslation(PASS_DOOR7.hx, 0, PASS_DOOR7.hz).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(-PASS_DOOR7.hx, 0, -PASS_DOOR7.hz));
let CAR7_WORLD: THREE.Matrix4 | null = null; // ma trận thế giới của xe (để tay phải bám tay nắm cửa)
const buildCar7 = (src: THREE.Group) => {
  const c = src.clone(true);
  const kill: THREE.Object3D[] = [];
  c.traverse((o) => { if (o.name.startsWith("WGT-") || o.name === "Plane" || (o as THREE.Light).isLight || (o as THREE.Camera).isCamera) kill.push(o); });
  kill.forEach((o) => o.parent?.remove(o));
  const glass = new THREE.MeshStandardMaterial({ color: "#0b0e12", roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  c.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
    m.material = ([] as THREE.Material[]).concat(m.material).map((x) => {
      const ph = x as THREE.MeshPhongMaterial;
      if (/glass/i.test(x.name) || ph.opacity < 0.99 || ph.transparent) return glass;
      const col = ph.color ?? new THREE.Color(0.5, 0.5, 0.5);
      const lum = 0.3 * col.r + 0.59 * col.g + 0.11 * col.b;
      return solid(new THREE.MeshStandardMaterial({ color: lum > 0.3 ? "#5d7184" : col.clone().multiplyScalar(0.6), roughness: lum > 0.3 ? 0.45 : 0.8, metalness: lum > 0.3 ? 0.35 : 0.2, side: THREE.DoubleSide }));
    });
  });
  const CAR_LEN = 4.45;
  c.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(c);
  c.scale.multiplyScalar(CAR_LEN / bb.getSize(new THREE.Vector3()).z);
  c.updateMatrixWorld(true);
  const bb2 = new THREE.Box3().setFromObject(c); const ce = bb2.getCenter(new THREE.Vector3());
  c.position.sub(new THREE.Vector3(ce.x, bb2.min.y, ce.z));
  const w = new THREE.Group(); w.add(c); w.updateMatrixWorld(true);
  // tách cửa phụ: tam giác có trọng tâm trong hộp cửa → bản sao "door", phần còn lại giữ ở thân xe (tam giác suy biến)
  const door = w.clone(true);
  const bm: THREE.Mesh[] = [], dm: THREE.Mesh[] = [];
  w.traverse((o) => { if ((o as THREE.Mesh).isMesh) bm.push(o as THREE.Mesh); });
  door.traverse((o) => { if ((o as THREE.Mesh).isMesh) dm.push(o as THREE.Mesh); });
  const cn = new THREE.Vector3(0, -0.27, -0.47).normalize(), P0 = new THREE.Vector3(0, 1.47, 0.86), D = PASS_DOOR7, v = new THREE.Vector3();
  const inDoor = (q: THREE.Vector3) => q.x > D.x0 && q.x < D.x1 && q.y > D.y0 && q.y < D.y1 && q.z > D.z0 && q.z < D.z1 && cn.dot(q.clone().sub(P0)) >= 0;
  bm.forEach((m, i) => {
    const geo = m.geometry = m.geometry.clone(), pos = geo.attributes.position;
    if (!geo.index) geo.setIndex([...Array(pos.count).keys()]);
    const dg = geo.clone(); dm[i].geometry = dg;
    const ib = geo.index!, id = dg.index!;
    for (let k = 0; k + 2 < ib.count; k += 3) {
      const q = new THREE.Vector3();
      for (let j = 0; j < 3; j++) q.add(v.fromBufferAttribute(pos, ib.getX(k + j)).applyMatrix4(m.matrixWorld));
      const tgt = inDoor(q.multiplyScalar(1 / 3)) ? ib : id;
      tgt.setX(k, tgt.getX(k + 2)); tgt.setX(k + 1, tgt.getX(k + 2));
    }
    ib.needsUpdate = true; id.needsUpdate = true;
  });
  const doorPivot = new THREE.Group(); doorPivot.matrixAutoUpdate = false; doorPivot.add(door); w.add(doorPivot);
  // khoang lái (tối): táp-lô, hai ghế, bóng bố ngồi lái (không mặt, như tài xế Phần 4) — vật đặc
  const dk = solid(new THREE.MeshStandardMaterial({ color: "#141518", roughness: 0.95, side: THREE.DoubleSide }));
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), dk); b.position.set(x, y, z); b.castShadow = true; w.add(b); return b; };
  box(1.45, 0.22, 0.45, 0, 0.82, 0.78); // táp-lô
  for (const sx of [-0.38, 0.38]) { box(0.5, 0.14, 0.5, sx, 0.45, -0.25); box(0.5, 0.62, 0.12, sx, 0.8, -0.55); }
  const dm2 = solid(new THREE.MeshStandardMaterial({ color: "#101113", roughness: 1 })); // bóng đen, không mặt (như tài xế Phần 4)
  const dadHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), dm2); dadHead.position.set(0.38, 1.12, -0.32); dadHead.scale.set(1, 1.15, 1.05); w.add(dadHead);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.26), dm2); torso.position.set(0.38, 0.78, -0.4); w.add(torso);
  for (const sx of [0.2, 0.56]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.5, 8), dm2); arm.position.set(sx, 0.86, -0.08); arm.rotation.x = deg(70); w.add(arm); }
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 24), dk); wheel.position.set(0.38, 0.95, 0.35); wheel.rotation.x = deg(-60); w.add(wheel);
  const moon = new THREE.PointLight("#8fa6c8", 0.12, 2.4, 2); moon.position.set(0, 1.35, -0.1); w.add(moon); // ánh trăng lọt qua kính: thấy được bóng bố
  const dash = new THREE.PointLight("#7fb0ff", 0, 1.6, 2); dash.position.set(0.38, 1.0, 0.45); w.add(dash); // đèn bảng đồng hồ hắt lên mặt bố
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff4dc").multiplyScalar(6), toneMapped: false });
  const lampOff = new THREE.MeshBasicMaterial({ color: "#2a2a28" });
  const lamps: THREE.Mesh[] = [], heads: THREE.SpotLight[] = [];
  for (const sx of [-0.62, 0.62]) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), lampM); l.position.set(sx, 0.72, 2.24); w.add(l); lamps.push(l);
    const sp = new THREE.SpotLight("#fff1d6", 900, 140, deg(24), 0.5, 1.15); sp.position.set(sx, 0.72, 2.3); sp.target.position.set(sx * 0.6, -0.6, 30); w.add(sp); w.add(sp.target); heads.push(sp);
  }
  heads[0].castShadow = true; heads[0].shadow.mapSize.set(1024, 1024); heads[0].shadow.bias = -0.0005;
  return { w, doorPivot, heads, lamps, lampM, lampOff, dash, dadHead };
};
const Car7: React.FC<{ t: number; src: THREE.Group }> = ({ t, src }) => {
  const car = useMemo(() => buildCar7(src), [src]);
  const on = PART === 7 ? (t < STL7.off ? 1 : 0) : 0; // Phần 8: xe chạy không đèn
  car.heads.forEach((l) => { l.intensity = 900 * on; l.visible = on > 0; });
  car.lamps.forEach((l) => { l.material = on ? car.lampM : car.lampOff; });
  car.dash.intensity = PART === 7 && t > STL7.carStop - 0.6 && t < STL7.off ? 0.25 : 0; car.dash.visible = car.dash.intensity > 0;
  car.doorPivot.matrix.copy(doorM7(PART === 7 ? doorAng7(t) : PART === 8 ? doorAng8(t) : 0)); car.doorPivot.matrixWorldNeedsUpdate = true;
  // bố quay đầu nhìn TÔI khi TÔI ngồi vào, rồi nhìn thẳng (nghe tiếng cào bên cửa mình thì cứng người)
  car.dadHead.rotation.y = PART === 7 ? -0.9 * smooth(t, STL7.dadA - 0.3, STL7.dadB) * (1 - smooth(t, STL7.scrapeA + 1.2, STL7.scrapeA + 1.8)) : 0;
  const idle = 0.003 * Math.sin(t * 52);
  const cp = carPose(t), running8 = PART === 8 && t > STL8.park + 0.3 ? 0 : 1;
  car.w.position.set(...P(cp.x, cp.y, idle * running8));
  car.w.rotation.set(0, Math.atan2(cp.hx, -cp.hy), 0); // mũi xe +z cục bộ → hướng (hx, hy) của sơ đồ
  car.w.updateMatrixWorld(true); CAR7_WORLD = car.w.matrixWorld.clone();
  return <primitive object={car.w} />;
};

// Phần 8: nhà trang trại một tầng (khối đặc, panel DoubleSide, kính tách mesh). Cửa chính + cửa phòng để mở sẵn (bố vội ra đón TÔI).
// trong nhà: trăng/trời không lọt qua tường (đèn bán cầu không đổ bóng) → giảm ánh nền khi đã vào nhà
const amb8 = (t: number) => PART === 8 ? lerp(1, 0.28, smooth(t, STL8.walkA, STL8.walkA + 1.0)) : 1;
const roomLit8 = (t: number) => PART === 8 && t >= STL8.on && t < STL8.slap;
const House8: React.FC<{ t: number }> = ({ t }) => {
  const M = useMemo(() => {
    const mk = (c: string, r = 0.9) => solid(new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide }));
    return { siding: mk("#5f5a52"), inner: mk("#a99f8a"), floor: mk("#5e4330", 0.8), roof: mk("#2f2b29"), trim: mk("#d8d2c4"), wood: mk("#6a5038"), bed: mk("#3d4a5c"), sheet: mk("#b8b2a6"), curtain: mk("#6b3f3a", 1), dark: mk("#1a1a1a"), plate: mk("#e8e4da", 0.5),
      glass: new THREE.MeshStandardMaterial({ color: "#0d1218", roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }) };
  }, []);
  const FL = HOUSE8.fl, H = HOUSE8.h, T = 0.12;
  const B = (k: string, m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => (
    <mesh key={k} material={m} position={P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)} castShadow receiveShadow><boxGeometry args={[x1 - x0, z1 - z0, y1 - y0]} /></mesh>);
  // tường dọc theo x (y cố định) có các ô trống [a, b, đáy, đỉnh]
  const wallX = (k: string, m: THREE.Material, y: number, x0: number, x1: number, holes: [number, number, number, number][] = []) => {
    const out: React.ReactElement[] = []; let cx = x0;
    [...holes].sort((a, b) => a[0] - b[0]).forEach(([a, b, lo, hi], i) => {
      if (a > cx) out.push(B(`${k}a${i}`, m, cx, a, y - T / 2, y + T / 2, FL, FL + H));
      if (lo > 0) out.push(B(`${k}l${i}`, m, a, b, y - T / 2, y + T / 2, FL, FL + lo));
      out.push(B(`${k}h${i}`, m, a, b, y - T / 2, y + T / 2, FL + hi, FL + H)); cx = b;
    });
    if (x1 > cx) out.push(B(`${k}e`, m, cx, x1, y - T / 2, y + T / 2, FL, FL + H));
    return out;
  };
  const wallY = (k: string, m: THREE.Material, x: number, y0: number, y1: number, holes: [number, number, number, number][] = []) => {
    const out: React.ReactElement[] = []; let cy = y0;
    [...holes].sort((a, b) => a[0] - b[0]).forEach(([a, b, lo, hi], i) => {
      if (a > cy) out.push(B(`${k}a${i}`, m, x - T / 2, x + T / 2, cy, a, FL, FL + H));
      if (lo > 0) out.push(B(`${k}l${i}`, m, x - T / 2, x + T / 2, a, b, FL, FL + lo));
      out.push(B(`${k}h${i}`, m, x - T / 2, x + T / 2, a, b, FL + hi, FL + H)); cy = b;
    });
    if (y1 > cy) out.push(B(`${k}e`, m, x - T / 2, x + T / 2, cy, y1, FL, FL + H));
    return out;
  };
  const lit = roomLit8(t);
  const lamp = useMemo(() => { const l = new THREE.PointLight("#ffd29a", 0, 10, 2); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.position.set(...P(100.5, 34.3, FL + 2.4)); return l; }, [FL]);
  lamp.intensity = lit ? 7 : 0;
  const spill = useMemo(() => { const sp = new THREE.SpotLight("#ffcf90", 0, 16, deg(20), 0.6, 1.4); sp.position.set(...P(100.7, 36.7, FL + 1.6)); sp.target.position.set(...P(SC8.x, SC8.y, 0.6)); return sp; }, [FL]);
  spill.intensity = lit ? 5 : 0;
  const rx = Math.atan2(1.9, 3.5 + 0.4);
  return (
    <group>
      {/* sàn nhà + hiên gỗ */}
      {B("floor", M.floor, HOUSE8.x0, HOUSE8.x1, HOUSE8.y0, HOUSE8.y1, 0, FL)}
      {B("porch", M.wood, 95.6, 100.0, 28.9, 30.0, 0, FL - 0.02)}
      {B("ceil", M.inner, HOUSE8.x0, HOUSE8.x1, HOUSE8.y0, HOUSE8.y1, FL + H, FL + H + 0.06)}
      {/* tường ngoài */}
      {wallX("S", M.siding, HOUSE8.y0, HOUSE8.x0, HOUSE8.x1, [[93.4, 95.0, 0.9, 2.0], [97.05, 97.95, 0, 2.15], [101.0, 102.4, 0.9, 2.0], [103.6, 105.0, 0.9, 2.0]])}
      {wallX("N", M.siding, HOUSE8.y1, HOUSE8.x0, HOUSE8.x1, [[94.0, 95.4, 0.9, 2.0], [WIN8.x0, WIN8.x1, WIN8.sill, WIN8.top], [103.6, 105.0, 0.9, 2.0]])}
      {wallY("W", M.siding, HOUSE8.x0, HOUSE8.y0, HOUSE8.y1)}
      {wallY("E", M.siding, HOUSE8.x1, HOUSE8.y0, HOUSE8.y1)}
      {/* tường trong: hành lang (x 97.0–98.4), phòng ngủ (x 98.4–102.6, y 31.5–37) */}
      {wallY("hw", M.inner, 97.0, HOUSE8.y0, HOUSE8.y1, [[31.6, 32.5, 0, 2.1]])}
      {wallY("rw", M.inner, ROOM8.x0, ROOM8.y0, ROOM8.y1, [[32.4, 33.3, 0, 2.1]])}
      {B("hs", M.inner, ROOM8.x0, HOUSE8.x1, ROOM8.y0 - T / 2, ROOM8.y0 + T / 2, FL, FL + H)}
      {wallY("re", M.inner, ROOM8.x1, ROOM8.y0, ROOM8.y1)}
      {B("hn", M.inner, 97.0, ROOM8.x0, 34.2 - T / 2, 34.2 + T / 2, FL, FL + H)}
      {B("h30", M.inner, ROOM8.x0 - T / 2, ROOM8.x0 + T / 2, HOUSE8.y0, ROOM8.y0, FL, FL + H)}
      {/* cửa chính mở sẵn vào trong (áp tường Tây hành lang), cửa phòng mở vào trong (bản lề phía Nam) */}
      {B("door1", M.wood, 97.07, 97.12, 30.06, 30.94, FL, FL + 2.1)}
      {B("door2", M.wood, ROOM8.x0 + 0.04, ROOM8.x0 + 0.92, 32.4, 32.45, FL, FL + 2.08)}
      {/* khung + kính cửa sổ phòng ngủ (kính là mesh riêng), rèm vải hai bên */}
      {B("sill", M.trim, WIN8.x0 - 0.06, WIN8.x1 + 0.06, WIN8.y - 0.12, WIN8.y + 0.1, FL + WIN8.sill - 0.04, FL + WIN8.sill)}
      {B("mull", M.trim, (WIN8.x0 + WIN8.x1) / 2 - 0.025, (WIN8.x0 + WIN8.x1) / 2 + 0.025, WIN8.y - 0.03, WIN8.y + 0.03, FL + WIN8.sill, FL + WIN8.top)}
      <mesh material={M.glass} position={P((WIN8.x0 + WIN8.x1) / 2, WIN8.y, FL + (WIN8.sill + WIN8.top) / 2)}><planeGeometry args={[WIN8.x1 - WIN8.x0, WIN8.top - WIN8.sill]} /></mesh>
      {[[93.4, 95.0, 30.0], [101.0, 102.4, 30.0], [103.6, 105.0, 30.0], [94.0, 95.4, 37.0], [103.6, 105.0, 37.0]].map(([a, b, y], i) => <mesh key={`g${i}`} material={M.glass} position={P((a + b) / 2, y, FL + 1.45)}><planeGeometry args={[b - a, 1.1]} /></mesh>)}
      {B("curL", M.curtain, WIN8.x0 - 0.42, WIN8.x0 - 0.05, WIN8.y - 0.16, WIN8.y - 0.12, FL + 0.6, FL + 2.3)}
      {B("curR", M.curtain, WIN8.x1 + 0.05, WIN8.x1 + 0.42, WIN8.y - 0.16, WIN8.y - 0.12, FL + 0.6, FL + 2.3)}
      {/* đồ trong phòng: giường, bàn học, công tắc, đèn trần */}
      {B("bed", M.bed, 101.4, 102.5, 31.7, 33.7, FL, FL + 0.45)}
      {B("sheet", M.sheet, 101.45, 102.45, 31.75, 32.2, FL + 0.45, FL + 0.55)}
      {B("desk", M.wood, 98.6, 99.4, 35.6, 36.85, FL + 0.72, FL + 0.76)}
      {B("deskL", M.wood, 98.62, 98.68, 35.62, 36.83, FL, FL + 0.72)}
      {B("deskR", M.wood, 99.32, 99.38, 35.62, 36.83, FL, FL + 0.72)}
      {B("plate", M.plate, SWITCH8.x - 0.02, SWITCH8.x + 0.0, SWITCH8.y - 0.04, SWITCH8.y + 0.04, FL + SWITCH8.h - 0.06, FL + SWITCH8.h + 0.06)}
      <mesh position={P(100.5, 34.3, FL + H - 0.08)}><sphereGeometry args={[0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color={lit ? new THREE.Color("#ffe2b0").multiplyScalar(2.2) : new THREE.Color("#3a3833")} toneMapped={!lit} side={THREE.DoubleSide} /></mesh>
      <primitive object={lamp} />
      <primitive object={spill} /><primitive object={spill.target} />
      {/* mái hồi (sống mái dọc trục x) */}
      <mesh material={M.roof} position={P((HOUSE8.x0 + HOUSE8.x1) / 2, HOUSE8.y0 + 1.75, FL + H + 1.0)} rotation={[-rx, 0, 0]} castShadow><boxGeometry args={[HOUSE8.x1 - HOUSE8.x0 + 0.6, 0.1, 4.3]} /></mesh>
      <mesh material={M.roof} position={P((HOUSE8.x0 + HOUSE8.x1) / 2, HOUSE8.y1 - 1.75, FL + H + 1.0)} rotation={[rx, 0, 0]} castShadow><boxGeometry args={[HOUSE8.x1 - HOUSE8.x0 + 0.6, 0.1, 4.3]} /></mesh>
      {/* hàng rào gỗ sau vườn (y 44) + lối đất vào sân */}
      {Array.from({ length: 12 }, (_, i) => B(`fp${i}`, M.wood, 90 + i * 2, 90.1 + i * 2, 43.95, 44.05, 0, 1.1))}
      {B("fr1", M.wood, 90, 112, 43.97, 44.03, 0.45, 0.55)}
      {B("fr2", M.wood, 90, 112, 43.97, 44.03, 0.9, 1.0)}
      <mesh position={P(93.5, 27.6, 0.006)} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 2.4]} /><meshStandardMaterial color="#4a4236" roughness={1} /></mesh>
    </group>
  );
};

const Car3: React.FC<{ t: number; src: THREE.Group }> = ({ t, src }) => {
  const { g, heads } = useMemo(() => {
    const c = src.clone(true);
    const kill: THREE.Object3D[] = [];
    c.traverse((o) => { if (o.name.startsWith("WGT-") || o.name === "Plane" || (o as THREE.Light).isLight || (o as THREE.Camera).isCamera) kill.push(o); });
    kill.forEach((o) => o.parent?.remove(o));
    const glass = new THREE.MeshStandardMaterial({ color: "#0b0e12", roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    c.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true;
      m.material = ([] as THREE.Material[]).concat(m.material).map((x) => {
        const ph = x as THREE.MeshPhongMaterial;
        if (/glass/i.test(x.name) || ph.opacity < 0.99 || ph.transparent) return glass;
        const col = ph.color ?? new THREE.Color(0.5, 0.5, 0.5);
        const lum = 0.3 * col.r + 0.59 * col.g + 0.11 * col.b;
        return solid(new THREE.MeshStandardMaterial({ color: lum > 0.3 ? (PART === 4 ? "#9c927a" : "#4a1216") : col.clone().multiplyScalar(0.6), roughness: lum > 0.3 ? 0.45 : 0.8, metalness: lum > 0.3 ? 0.35 : 0.2, side: THREE.DoubleSide }));
      });
    });
    const CAR_LEN = 4.45;
    c.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(c);
    c.scale.multiplyScalar(CAR_LEN / bb.getSize(new THREE.Vector3()).z);
    c.updateMatrixWorld(true);
    const bb2 = new THREE.Box3().setFromObject(c); const ce = bb2.getCenter(new THREE.Vector3());
    c.position.sub(new THREE.Vector3(ce.x, bb2.min.y, ce.z));
    const w = new THREE.Group(); w.add(c); // mũi xe +z cục bộ
    const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff4dc").multiplyScalar(6), toneMapped: false });
    const tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff2418").multiplyScalar(4), toneMapped: false });
    const heads: THREE.SpotLight[] = [];
    for (const sx of [-0.62, 0.62]) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), lampM); l.position.set(sx, 0.72, 2.24); w.add(l);
      const r = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), tailM); r.position.set(sx * 1.05, 0.86, -2.24); r.rotation.y = Math.PI; w.add(r);
      const sp = new THREE.SpotLight("#fff1d6", 1400, 140, deg(22), 0.5, 1.15); sp.position.set(sx, 0.72, 2.3); sp.target.position.set(sx * 0.6, -1.0, 30); w.add(sp); w.add(sp.target); heads.push(sp);
    }
    heads[0].castShadow = true; heads[0].shadow.mapSize.set(1024, 1024); heads[0].shadow.bias = -0.0005;
    if (PART === 4) { // bóng tài xế sau kính (ghế trái), không mặt
      const dm = solid(new THREE.MeshStandardMaterial({ color: "#121212", roughness: 1 }));
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), dm); head.position.set(0.38, 1.12, -0.15); head.scale.set(1, 1.15, 1.05); w.add(head);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.25), dm); torso.position.set(0.38, 0.82, -0.25); w.add(torso);
      w.userData.driver = head;
    }
    return { g: w, heads };
  }, [src]);
  heads.forEach((l) => { l.intensity = 900 * smooth(t, 0, 0.9); });
  const c = carAt3(t);
  g.visible = PART === 4 ? t < 17 : t < 13;
  const drv = g.userData.driver as THREE.Mesh | undefined;
  if (drv) drv.rotation.y = -1.2 * smooth(t, STL4.stop + 0.6, STL4.stop + 1.2) * (1 - smooth(t, STL4.go - 0.3, STL4.go)); // tài xế quay đầu nhìn ra cánh đồng (bên phải xe)
  g.position.set(...P(c.x, c.y));
  g.rotation.y = Math.atan2(c.hx, -c.hy); // mũi +z cục bộ → hướng (hx, hy) của sơ đồ (z cảnh = -y)
  return <primitive object={g} />;
};

const Scarecrow: React.FC<{ src: THREE.Group; t: number }> = ({ src, t }) => {
  const obj = useMemo(() => {
    const g = SkeletonUtils.clone(src) as THREE.Group; // SkinnedMesh: phải clone cả bộ xương
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true; m.frustumCulled = false; m.visible = true;
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        solid(mat); mat.side = THREE.DoubleSide; mat.emissive = new THREE.Color(0); mat.roughness = 0.95; mat.metalness = 0; mat.color = new THREE.Color(1.35, 1.3, 1.25);
        m.material = mat;
      }
    });
    g.updateMatrixWorld(true);
    // chiều cao đo bằng xương (hộp bao của SkinnedMesh không tính phép biến đổi của Armature)
    const top = g.getObjectByName("head_end"), toe = g.getObjectByName("LeftToeBase");
    const hNow = top && toe ? top.getWorldPosition(new THREE.Vector3()).y - toe.getWorldPosition(new THREE.Vector3()).y + 0.12 : 1.7;
    g.scale.multiplyScalar(SCARECROW.h / Math.max(0.05, hNow));
    // dang hai tay ngang chữ T như bù nhìn cắm cọc (mô hình gốc ở tư thế chữ A)
    g.updateMatrixWorld(true);
    for (const side of ["Left", "Right"]) {
      const arm = g.getObjectByName(side + "Arm"), fore = g.getObjectByName(side + "ForeArm"), hand = g.getObjectByName(side + "Hand");
      if (!arm || !fore || !hand) continue;
      const out = Math.sign(wpos(arm).x - g.position.x) || (side === "Left" ? 1 : -1);
      aim(arm, fore, wpos(arm).add(new THREE.Vector3(out, -0.05, 0)));
      aim(fore, hand, wpos(fore).add(new THREE.Vector3(out, -0.12, 0.05)));
    }
    g.updateMatrixWorld(true);
    // tư thế "buông tay" (Phần 4 trở đi): tay thõng xuống, hơi ra trước — lưu cả hai bộ quaternion để chuyển qua lại
    const armBones = ["Left", "Right"].flatMap((sd) => ["Arm", "ForeArm", "Hand"].map((b) => g.getObjectByName(sd + b))).filter(Boolean) as THREE.Object3D[];
    const qT = armBones.map((b) => b.quaternion.clone());
    for (const side of ["Left", "Right"]) {
      const arm = g.getObjectByName(side + "Arm"), fore = g.getObjectByName(side + "ForeArm"), hand = g.getObjectByName(side + "Hand");
      if (!arm || !fore || !hand) continue;
      const out = Math.sign(wpos(arm).x - g.position.x) || (side === "Left" ? 1 : -1);
      aim(arm, fore, wpos(arm).add(new THREE.Vector3(out * 0.12, -1, 0.06)));
      aim(fore, hand, wpos(fore).add(new THREE.Vector3(out * 0.03, -1, 0.1)));
    }
    const qH = armBones.map((b) => b.quaternion.clone());
    armBones.forEach((b, i) => b.quaternion.copy(qT[i]));
    g.updateMatrixWorld(true);
    g.position.set(...P(SCARECROW.x, SCARECROW.y));
    g.rotation.y = 0; // mặt nhìn +z cảnh = Nam (về phía đường)
    g.updateMatrixWorld(true);
    const head = g.getObjectByName("Head");
    const anims = (src.userData.anims ?? []) as THREE.AnimationClip[];
    let mixer: THREE.AnimationMixer | null = null, clipDur = 3;
    const restQ = new Map<THREE.Object3D, [THREE.Quaternion, THREE.Vector3]>();
    g.traverse((o) => { if ((o as THREE.Bone).isBone) restQ.set(o, [o.quaternion.clone(), o.position.clone()]); });
    if (anims.length) {
      const clip = anims[0].clone();
      clip.tracks = clip.tracks.filter((tr) => !/(Arm|Hand|Shoulder|Head|neck)\./.test(tr.name) && !/Hips\.position/.test(tr.name) && !/^(Armature|char1|Scene)\./.test(tr.name)); // tay/đầu do mã điều khiển; tại chỗ
      clipDur = clip.duration; mixer = new THREE.AnimationMixer(g); mixer.clipAction(clip).play();
    }
    const restPose = () => restQ.forEach(([q, p], b) => { if (!/(Arm|Hand|Head)$/.test(b.name)) { b.quaternion.copy(q); b.position.copy(p); } });
    // Phần 6: vươn cao bằng cách đẩy xương sống/cổ lên (vải áo giãn theo trọng số da). Đổi mét → đơn vị xương cục bộ.
    const sp = g.getObjectByName("Spine"), sp1 = g.getObjectByName("Spine01"), nk = g.getObjectByName("neck");
    const unitM = sp && sp1 ? wpos(sp).distanceTo(wpos(sp1)) / Math.max(1e-6, sp.position.length()) : 0.0176;
    const stretch = [sp1, sp, nk].filter(Boolean).map((b) => ({ b: b!, y0: b!.position.y }));
    return { g, head, q0: head ? head.quaternion.clone() : new THREE.Quaternion(), armBones, qT, qH, mixer: PART === 5 || PART === 6 ? mixer : null, clipDur, restPose, stretch, unitM };
  }, [src]);
  // Phần 2 trở đi: đầu nghiêng ~16° về phía cái đèn (sang trái của nó, ngửa nhẹ) — xoay quanh trục thế giới rồi đổi về hệ cục bộ
  let tilt = PART === 2 ? smooth(t, STL2.tiltA, STL2.tiltB) : PART > 2 ? 1 : 0;
  if (PART === 5) tilt *= 1 - smooth(t, STL5.lookA, STL5.lookB) * (1 - smooth(t, STL5.backA, STL5.backB)); // đầu thẳng lại khi nhìn TÔI
  if (PART === 6) tilt *= 1 - smooth(t, STL6.shrinkA, STL6.walkA + 0.5) + 0.0;
  if (PART >= 7) tilt = 0; // đầu áp vào đèn (nghiêng như cũ) → thẳng lại khi lê đi
  // động tác đi loạng choạng có sẵn trong mô hình (Unsteady_Walk, tại chỗ) khi nó bước xuống / băng qua đường
  if (obj.mixer) { const w = walking5(t); obj.g.visible = true; obj.mixer.setTime(w ? (t - STL5.roadA) % (obj.clipDur || 3) : 0); if (!w) obj.restPose(); }
  { const [sx, sy] = scarePos(t); obj.g.position.set(...P(sx, sy)); }
  if (PART === 6) {
    // vươn: chia đều độ cao thêm cho Spine01 / Spine / cổ (đơn vị cục bộ = mét / unitM)
    const gm = grow6(t) + 0.02 * Math.sin(t * 31) * (grow6(t) > 0.05 && t < STL6.shrinkA ? 1 : 0);
    obj.stretch.forEach(({ b, y0 }) => { b.position.y = y0 + gm / obj.stretch.length / obj.unitM; });
    // hướng mặt: khi lê theo đường thì quay theo hướng đi; đứng dưới đèn thì quay mặt về Nam như cũ
    if (t > STL6.walkA && t < STL6.walkB + 0.3) { const [, , dx, dy] = along(PATH6, (t - STL6.walkA) / (STL6.walkB - STL6.walkA)); obj.g.rotation.y = Math.atan2(dx, -dy); }
    else obj.g.rotation.y = t >= STL6.walkB ? Math.atan2(-1, 0.15) : 0;
  }
  if (PART === 8) {
    if (t < STL8.cut) { const [, , dx, dy] = along(PATH7C, (STL7.dur - STL7.leaveA + t) / 12); obj.g.rotation.y = Math.atan2(dx, -dy); }
    else obj.g.rotation.y = 0; // mặt nhìn về Nam = về phía cửa sổ
    // sau khi tắt đèn: núp dưới bậu cửa sổ (chân lún xuống đất, tường dưới bậu che) rồi nhổm lên, mặt ngang mắt sát kính
    if (t > STL8.slap + 0.5) obj.g.position.y -= lerp(3.2, 0.78, smooth(t, STL8.riseA, STL8.riseB));
  }
  if (PART === 7) {
    const S = STL7;
    const gm = 1.5 * smooth(t, S.growA, S.growB);
    obj.stretch.forEach(({ b, y0 }) => { b.position.y = y0 + gm / obj.stretch.length / obj.unitM; });
    const head = (pts: [number, number][], u: number) => { const [, , dx, dy] = along(pts, u); return Math.atan2(dx, -dy); };
    let ry = lerp(Math.atan2(-1, 0.15), head(PATH7A, 0), smooth(t, S.turnA, S.turnB));
    if (t >= S.walkA) ry = head(PATH7A, (t - S.walkA) / (S.walkB - S.walkA));
    if (t >= S.walkB) ry = lerp(ry, -Math.PI / 2, smooth(t, S.walkB, S.walkB + 0.5)); // quay mặt về phía xe (Tây), dang tay
    if (t >= S.creepA) ry = head(PATH7B, (t - S.creepA) / (S.scrapeB - S.creepA));
    if (t >= S.scrapeB) ry = lerp(ry, 0, smooth(t, S.scrapeB, S.leaveA)); // dừng cạnh cửa lái, nhìn vào trong
    if (t >= S.leaveA) ry = head(PATH7C, (t - S.leaveA) / 12);
    obj.g.rotation.y = ry;
  }
  // từ Phần 2: bao tải/áo bạc màu dưới trăng → hiện thành hình chữ thập nhợt nhạt trên nền rừng đen (60 m vẫn đọc được)
  obj.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.MeshStandardMaterial).emissive.setRGB(...((PART >= 2 ? [0.16, 0.16, 0.15] : [0, 0, 0]) as V3)); });
  // tay: chữ T ↔ buông dài (kéo dãn cánh tay + cẳng tay để gần chạm đất)
  { const hk = hangAt(t);
    obj.armBones.forEach((b, i) => { b.quaternion.copy(obj.qT[i]).slerp(obj.qH[i], hk); const nm = b.name; const ex = PART >= 5 ? 1.5 : 1; const st = /ForeArm$/.test(nm) ? 1 + 0.55 * ex * hk : /Arm$/.test(nm) ? 1 + 0.35 * ex * hk : 1; b.scale.set(1, st, 1); if (/Hand$/.test(nm)) b.scale.set(1, 1 / (1 + 0.55 * ex * hk), 1); }); }
  // Phần 4: đầu xoay theo luồng đèn pha (G11a) + cú giật đớp thiêu thân (G14)
  let track = 0, jerk = 0;
  if (PART === 5) {
    const [sx, sy] = scarePos(t);
    const look = smooth(t, STL5.lookA, STL5.lookB) * (1 - smooth(t, STL5.backA, STL5.backB));
    track = Math.atan2(SEAT.x - sx, sy - SEAT.y) * look; // quay phắt về phía ánh điện thoại
    jerk = deg(10) * look;
  }
  if (PART === 6) { // nhai kính: đầu cúi xuống, giật nhịp nhai
    const ch = smooth(t, STL6.chewA, STL6.chewA + 0.5) * (1 - smooth(t, STL6.chewB, STL6.chewB + 0.4));
    jerk = ch * (deg(22) + deg(5) * Math.abs(Math.sin(t * 7.5)));
    jerk += deg(9) * Math.exp(-(((t - STL6.crash) / 0.07) ** 2)); // giật lúc choang
  }
  if (PART === 4) {
    const c = carAt3(t), [sx, sy] = scarePos(t);
    const ang = Math.atan2(c.x - sx, sy - c.y); // quay quanh trục đứng: + về phía Đông
    track = Math.max(-deg(75), Math.min(deg(75), ang)) * smooth(t, 0.3, 1.0) * (1 - smooth(t, 3.2, 4.2));
    jerk = deg(32) * Math.exp(-(((t - STL4.snap) / 0.08) ** 2));
  }
  if (obj.head) {
    const hd = obj.head; hd.quaternion.copy(obj.q0);
    if (tilt > 0 || track !== 0 || jerk > 0.001) {
      hd.parent!.updateWorldMatrix(true, false);
      const pw = hd.parent!.getWorldQuaternion(new THREE.Quaternion());
      const wq = pw.clone().multiply(hd.quaternion);
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), track).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), jerk)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(-7) * tilt, 0, deg(16) * tilt, "XYZ")));
      hd.quaternion.copy(pw.clone().invert().multiply(turn.multiply(wq)));
    }
  }
  return <primitive object={obj.g} />;
};

// ---------------------------------------------------------------- điện thoại (SmartPhone.fbx, chủ kênh gửi): đơn vị cm, dài 14,7 cm theo z, màn hình hướng −y.
// Chuẩn hoá: trục dài = Y cục bộ, màn hình = +Z cục bộ, tâm ở gốc. Bỏ tấm nền "Plane" và logo hãng (không để thương hiệu thật).
const PHONE_SCREEN = { w: 0.066, h: 0.138 };
const screenTex = (mode: "home" | "call" | "ended" | "msg" | "msg6" | "msg8") => canvasTex(264, 552, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 552); g.addColorStop(0, "#1d2a44"); g.addColorStop(1, "#0b0f1a"); c.fillStyle = g; c.fillRect(0, 0, 264, 552);
  c.fillStyle = "#fff"; c.textAlign = "center";
  if (mode === "home") { c.font = "bold 64px DejaVu Sans"; c.fillText("11:42", 132, 120); c.font = "20px DejaVu Sans"; c.fillText("Friday, November 27", 132, 156); c.font = "bold 26px DejaVu Sans"; c.fillText("Dad", 132, 330); c.fillStyle = "#2fbf5a"; c.beginPath(); c.arc(132, 420, 40, 0, 7); c.fill(); c.fillStyle = "#fff"; c.font = "bold 22px DejaVu Sans"; c.fillText("CALL", 132, 428); }
  else if (mode === "msg") { c.font = "bold 64px DejaVu Sans"; c.fillText("11:48", 132, 120); c.font = "20px DejaVu Sans"; c.fillText("Friday, November 27", 132, 156); c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.roundRect(12, 300, 200, 118, 18); c.fill(); c.fillStyle = "#111"; c.textAlign = "left"; c.font = "bold 22px DejaVu Sans"; c.fillText("Dad", 28, 334); c.font = "22px DejaVu Sans"; c.fillText("15 more min.", 28, 370); c.fillText("Stay put.", 28, 400); c.textAlign = "center"; }
  else if (mode === "msg8") { c.font = "bold 64px DejaVu Sans"; c.fillText("12:31", 132, 120); c.font = "20px DejaVu Sans"; c.fillText("Saturday, November 28", 132, 156); c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.roundRect(12, 300, 236, 128, 18); c.fill(); c.fillStyle = "#111"; c.textAlign = "left"; c.font = "bold 22px DejaVu Sans"; c.fillText("Dad", 28, 334); c.font = "22px DejaVu Sans"; c.fillText("Lights off.", 28, 370); c.fillText("Don't open the curtains.", 28, 402); c.textAlign = "center"; }
  else if (mode === "msg6") { c.font = "bold 64px DejaVu Sans"; c.fillText("11:59", 132, 120); c.font = "20px DejaVu Sans"; c.fillText("Friday, November 27", 132, 156); c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.roundRect(12, 300, 220, 96, 18); c.fill(); c.fillStyle = "#111"; c.textAlign = "left"; c.font = "bold 22px DejaVu Sans"; c.fillText("Dad", 28, 334); c.font = "22px DejaVu Sans"; c.fillText("Almost there.", 28, 372); c.textAlign = "center"; }
  else if (mode === "ended") { c.font = "22px DejaVu Sans"; c.fillStyle = "#b9c0cc"; c.fillText("Call ended", 132, 120); c.fillStyle = "#fff"; c.font = "bold 52px DejaVu Sans"; c.fillText("Dad", 132, 190); c.font = "26px DejaVu Sans"; c.fillStyle = "#b9c0cc"; c.fillText("0:14", 132, 232); }
  else { c.font = "22px DejaVu Sans"; c.fillText("calling…", 132, 120); c.font = "bold 52px DejaVu Sans"; c.fillText("Dad", 132, 190); c.fillStyle = "#d8403a"; c.beginPath(); c.arc(132, 460, 40, 0, 7); c.fill(); }
});
const usePhone = (src: THREE.Group) => useMemo(() => {
  const p = src.clone(true);
  p.traverse((o) => {
    if ((o as THREE.Light).isLight && PART >= 6) { o.visible = false; return; } // phone.fbx có sẵn đèn trong file → làm sáng cả mặt đất khi điện thoại ở sát cỏ (Phần 6)
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (m.name === "Plane" || m.name === "MI_Logo") { m.visible = false; return; }
    m.material = ([] as THREE.Material[]).concat(m.material).map((x) => solid(new THREE.MeshStandardMaterial({ color: /metal/i.test(x.name) ? "#3a3c40" : /glass|camara/i.test(x.name) ? "#101114" : "#16181c", metalness: 0.5, roughness: 0.35 })));
  });
  p.scale.setScalar(0.01); p.rotation.x = -Math.PI / 2; p.position.set(0, -0.0735, 0.0005);
  const home = screenTex("home"), call = screenTex("call"), ended = screenTex("ended"), msg = screenTex("msg"), msg6 = screenTex("msg6"), msg8 = screenTex("msg8");
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PHONE_SCREEN.w, PHONE_SCREEN.h), new THREE.MeshBasicMaterial({ map: home, toneMapped: false }));
  scr.position.set(0, 0, 0.0052);
  const g = new THREE.Group(); g.add(p); g.add(scr);
  const glow = new THREE.PointLight("#bcd4ff", 0, 2.2, 2); glow.position.set(0, 0, 0.06); g.add(glow); // ánh màn hình
  return { g, scr, home, call, ended, msg, msg6, msg8, glow };
}, [src]);

// ---------------------------------------------------------------- thân + tay (Remy Mixamo, đầu ẩn), cách giải tay đã duyệt ở Mile 14
type Pose = { w: THREE.Vector3; f: THREE.Vector3; n: THREE.Vector3; g: number; th: number; per?: number[]; ref: "palm" | "tip" };
const BodyRig: React.FC<{ t: number; src: THREE.Group; phoneSrc: THREE.Group }> = ({ t, src, phoneSrc }) => {
  const { camera } = useThree();
  const rig = useMemo<RemyRig & { skinMats: THREE.MeshPhysicalMaterial[] }>(() => {
    const r = buildRemyRig(src);
    r.r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) ([] as THREE.Material[]).concat(m.material).forEach((x) => { if (/top/i.test(x.name) || (x as THREE.MeshPhysicalMaterial).color?.getHexString() === "8f8a62") (x as THREE.MeshPhysicalMaterial).color = new THREE.Color("#2a3446"); }); });
    // tay/da: tối bớt + bỏ bớt sheen, đổ và nhận bóng để bóng tay rõ hơn dưới đèn đường (chủ kênh duyệt 30.11)
    const skinMats: THREE.MeshPhysicalMaterial[] = [];
    r.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
      ([] as THREE.Material[]).concat(m.material).forEach((x) => { const pm = x as THREE.MeshPhysicalMaterial; if (/body/i.test(x.name) || pm.sheen > 0) { pm.color = new THREE.Color(0.5, 0.48, 0.46); pm.sheen = 0.05; pm.roughness = 0.78; pm.specularIntensity = 0.25; skinMats.push(pm); } }); });
    return { ...r, skinMats };
  }, [src]);
  const phone = usePhone(phoneSrc);
  const pocketLight = useMemo(() => new THREE.PointLight("#9cc4ff", 0, 1.6, 2), []);
  const { r, g, bones, rest, primary, L, R, eyeMid, syncDup } = rig;
  const { pos, yaw } = camAt(t);
  const by = deg(yaw);
  g.position.set(...pos);
  g.rotation.set(0, by + Math.PI, 0);
  r.position.set(-eyeMid.x, -eyeMid.y, -eyeMid.z - 0.07);
  for (const [b, q] of rest) b.quaternion.copy(q);
  for (const hb of bones["Head"] ?? []) hb.scale.setScalar(0.001);
  for (const nb of bones["Neck"] ?? []) nb.scale.setScalar(0.4);
  g.updateMatrixWorld(true);
  const cam = camera as THREE.PerspectiveCamera; cam.updateMatrixWorld(true);
  const camRel = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(cam.matrixWorld);
  const camDir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(cam.matrixWorld);
  const nrm = (v: THREE.Vector3) => v.clone().normalize();
  const fwd = new THREE.Vector3(-Math.sin(by), 0, -Math.cos(by)), right = new THREE.Vector3(Math.cos(by), 0, -Math.sin(by)), up = new THREE.Vector3(0, 1, 0), down = up.clone().negate();
  const E = new THREE.Vector3(...pos);
  // chạy: tay đánh theo bước (ngoài khung), dừng: buông dọc hông
  const run = PART === 1 && t < STL.stop ? 1 - smooth(t, STL.stop - 0.6, STL.stop) : PART === 7 && t > STL7.runA && t < STL7.runB ? Math.sin(Math.PI * (t - STL7.runA) / (STL7.runB - STL7.runA)) ** 0.5 : 0;
  const sitK = PART === 2 ? smooth(t, STL2.sitA, STL2.sitB) : PART === 3 ? 1 - smooth(t, STL3.standA, STL3.standB) * (1 - smooth(t, STL3.sitA, STL3.sitB)) : PART === 4 ? 1 - smooth(t, STL4.standA, STL4.standB) * (1 - smooth(t, STL4.sitA, STL4.sitB)) : PART === 5 ? 1 - smooth(t, STL5.standA, STL5.standB) : PART === 7 ? smooth(t, STL7.inB - 0.5, STL7.inB) : PART === 8 ? 1 - smooth(t, STL8.outA, STL8.outB) : 0;
  const swing = (s: number) => run * 0.22 * Math.sin(t * 2 * Math.PI * 1.3 + (s > 0 ? 0 : Math.PI));
  const restStand = (s: number): Pose => ({ w: E.clone().add(right.clone().multiplyScalar(s * 0.23)).add(down.clone().multiplyScalar(0.8 - run * 0.25)).add(fwd.clone().multiplyScalar(0.04 + swing(s))), f: nrm(down.clone().add(fwd.clone().multiplyScalar(0.2 + run * 0.6))), n: nrm(right.clone().multiplyScalar(-s)), g: 0.35 + run * 0.4, th: 0.2, ref: "palm" });
  const blend = (a: Pose, b: Pose, k: number): Pose => ({ w: a.w.clone().lerp(b.w, k), f: nrm(a.f.clone().lerp(b.f, k)), n: nrm(a.n.clone().lerp(b.n, k)), g: lerp(a.g, b.g, k), th: lerp(a.th, b.th, k), per: (a.per || b.per) ? [0, 1, 2, 3].map((i) => lerp((a.per ?? [1, 1, 1, 1])[i], (b.per ?? [1, 1, 1, 1])[i], k)) : undefined, ref: k > 0.5 ? b.ref : a.ref });
  const restP = (s: number): Pose => sitK > 0 ? blend(restStand(s), { w: E.clone().add(right.clone().multiplyScalar(s * 0.17)).add(down.clone().multiplyScalar(0.66)).add(fwd.clone().multiplyScalar(0.32)), f: nrm(fwd.clone().add(down.clone().multiplyScalar(0.3))), n: down.clone(), g: 0.45, th: 0.25, ref: "palm" }, sitK) : restStand(s);
  const refPt = (A: Arm, kind: Pose["ref"]) => kind === "palm" ? wpos(A.hand).lerp(wpos(A.mid), 0.75) : (() => { const a = wpos(A.fingers[0][1]), b = wpos(A.fingers[0][2]); return b.clone().add(b.clone().sub(a).multiplyScalar(0.9)); })();
  const place = (A: Arm, p: Pose, pole: THREE.Vector3) => {
    let tgt = p.w.clone().sub(p.f.clone().multiplyScalar(p.ref === "palm" ? 0.075 : 0.17));
    const fb = [...A.fingers.flat(), ...A.thumb];
    for (let i = 0; i < 4; i++) {
      solveArm(A, tgt, pole, p.f, p.n, 0.35);
      for (const b of fb) b.quaternion.copy(rest.get(b)!);
      grip(A, p.g, p.th, 1, p.per ?? [1, 1, 1, 1]);
      g.updateMatrixWorld(true);
      tgt = tgt.add(p.w.clone().sub(refPt(A, p.ref)).multiplyScalar(0.8));
    }
  };
  // ===== TAY PHẢI
  let pR = restP(1);
  // G01: vẫy theo xe buýt — bàn tay mở, lòng bàn tay hướng ra trước, đưa qua lại (Phần 3: vẫy chiếc xe thứ nhất)
  if (PART === 1 || PART === 3) {
    const wA = PART === 3 ? STL3.waveA : STL.waveA, wB = PART === 3 ? STL3.waveB : STL.waveB;
    const k = smooth(t, wA, wA + 0.35) * (1 - smooth(t, wB - 0.3, wB));
    if (k > 0) {
      const wv = Math.sin((t - wA) * 2 * Math.PI * 2.2);
      const wave: Pose = { w: camRel(0.2 + 0.05 * wv, 0.02, -0.5), f: nrm(camDir(0.15 * wv, 1, -0.25)), n: camDir(0, 0, -1), g: 0.08, th: 0.05, ref: "palm" };
      pR = blend(pR, wave, k);
    }
  }
  // Phần 7: vẫy hai tay trong luồng đèn pha (G27–G28) rồi tay phải nắm tay nắm cửa phụ, kéo cửa mở (G29)
  let pL7: Pose | null = null;
  if (PART === 7) {
    const S7 = STL7;
    const k = smooth(t, S7.runB - 1.6, S7.runB - 1.0) * (1 - smooth(t, S7.off + 0.1, S7.off + 0.6));
    if (k > 0) {
      const wv = Math.sin((t - S7.runA) * 2 * Math.PI * 2.0);
      pR = blend(pR, { w: camRel(0.24 + 0.07 * wv, 0.1, -0.5), f: nrm(camDir(0.2 * wv, 1, -0.2)), n: camDir(0, 0, -1), g: 0.08, th: 0.05, ref: "palm" }, k);
      pL7 = { w: camRel(-0.24 - 0.07 * wv, 0.1, -0.5), f: nrm(camDir(-0.2 * wv, 1, -0.2)), n: camDir(0, 0, -1), g: 0.08, th: 0.05, ref: "palm" };
      pL7 = blend(restP(-1), pL7, k);
    }
    const kh = smooth(t, S7.handA, S7.handB) * (1 - smooth(t, S7.openB, S7.openB + 0.4));
    if (kh > 0 && CAR7_WORLD) {
      const M = CAR7_WORLD.clone().multiply(doorM7(doorAng7(t)));
      const hp = new THREE.Vector3(-0.9, 0.95, 0.02).applyMatrix4(M); // tay nắm: mặt ngoài cửa, gần mép sau
      const inward = new THREE.Vector3(1, 0, 0).transformDirection(M); // hướng vào thân cửa
      const back = new THREE.Vector3(0, 0, 1).transformDirection(M);
      pR = blend(pR, { w: hp.clone().add(inward.clone().multiplyScalar(-0.03)), f: nrm(back.clone().add(down.clone().multiplyScalar(0.2))), n: inward, g: 0.75, th: 0.35, ref: "palm" }, kh);
    }
  }
  // G03: ngón trỏ dò bảng giờ: dòng 23:41 (cuối) → dừng → lên dòng 5:12 (đầu)
  if (PART === 1) {
    const k = smooth(t, STL.traceA - 0.3, STL.traceA + 0.15) * (1 - smooth(t, STL.traceB, STL.traceB + 0.45));
    if (k > 0) {
      const row = (px: number) => 1.52 + 0.18 - (px / 384) * 0.36;
      const u = smooth(t, STL.traceA + 0.9, STL.traceB - 0.2);
      const ty = lerp(row(326), row(88), u), tx = POLE.x - ((lerp(45, 30, u) / 256) - 0.5) * 0.24;
      const tip = new THREE.Vector3(tx, ty - 0.004, -(POLE.y + 0.05 + 0.014));
      const pt: Pose = { w: tip, f: nrm(new THREE.Vector3(0.25, 0.35, 1)), n: nrm(new THREE.Vector3(0.5, -0.2, 0.2)), g: 1.0, th: 0.75, per: [0.04, 1.2, 1.3, 1.35], ref: "tip" };
      pR = blend(pR, pt, k);
    }
  }
  // G04: rút điện thoại túi phải → trước mắt (dọc, màn hình về phía mắt) → ngón cái bấm CALL → áp tai phải
  let phoneOn = false;
  // Phần 2: bắt đầu ở tai (kUp = kEar = 1) → hạ xuống trước mắt (Call ended) → cất túi
  const kUp = PART === 2 ? 1 - smooth(t, STL2.pocketA, STL2.pocketB) : smooth(t, STL.phoneA, STL.phoneB);
  const kEar = PART === 2 ? 1 - smooth(t, STL2.lowerA, STL2.lowerB) : smooth(t, STL.dial + 0.25, STL.ear);
  let PC = new THREE.Vector3(), PQ = new THREE.Quaternion();
  if (kUp > 0 && PART <= 2) {
    phoneOn = true;
    const pocket = E.clone().add(right.clone().multiplyScalar(0.2)).add(down.clone().multiplyScalar(0.85)).add(fwd.clone().multiplyScalar(0.05));
    const front = camRel(0.05, -0.08, -0.33);
    const ear = camRel(0.1, -0.02, 0.04);
    const fr = (S: THREE.Vector3, U: THREE.Vector3) => { const X = nrm(U.clone().cross(S)); const U2 = nrm(S.clone().cross(X)); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, U2, S)); };
    const qPocket = fr(right.clone(), down.clone()), qFront = fr(nrm(camDir(0, 0.15, 1)), camDir(0.15, 1, 0)), qEar = fr(nrm(camDir(-1, 0, 0.3)), camDir(0, 1, -0.4));
    PC = pocket.clone().lerp(front, kUp).add(up.clone().multiplyScalar(0.06 * Math.sin(Math.PI * kUp))).lerp(ear, kEar);
    PQ = qPocket.clone().slerp(qFront, kUp).slerp(qEar, kEar);
    if (PART === 2 && kEar > 0 && kEar < 1) {
      // Phần 2: không quay điện thoại ngay trước mắt (cổ tay không vặn kịp → ngón xuyên màn hình).
      // Hạ thẳng từ tai xuống ngang ngực (dưới mép khung), xoay ở đó, rồi đưa lên trước mắt.
      const low = E.clone().add(right.clone().multiplyScalar(0.16)).add(down.clone().multiplyScalar(0.5)).add(fwd.clone().multiplyScalar(0.12));
      const u = 1 - kEar; // 0 = tai, 1 = trước mắt
      const a = smooth(u, 0, 0.45), b = smooth(u, 0.55, 1);
      PC = ear.clone().lerp(low, a).lerp(front, b);
      PQ = qEar.clone().slerp(qFront, smooth(u, 0.25, 0.65));
    }
    const S = new THREE.Vector3(0, 0, 1).applyQuaternion(PQ), U = new THREE.Vector3(0, 1, 0).applyQuaternion(PQ), X = new THREE.Vector3(1, 0, 0).applyQuaternion(PQ);
    // lòng bàn tay áp mặt sau (lệch phải), ngón vòng qua cạnh trái, ngón cái ở cạnh dưới phải
    const tap = PART === 1 ? Math.exp(-(((t - STL.dial) / 0.07) ** 2)) : 0;
    const hold: Pose = { w: PC.clone().add(S.clone().multiplyScalar(-0.02)).add(X.clone().multiplyScalar(0.032)).add(U.clone().multiplyScalar(-0.045)), f: nrm(X.clone().multiplyScalar(-1).add(U.clone().multiplyScalar(0.15))), n: S.clone(), g: 0.62, th: PART === 2 ? 0.0 : 0.12 + 0.3 * tap, per: [0.9, 1.0, 1.05, 1.1], ref: "palm" };
    pR = blend(pR, hold, PART === 2 ? 1 - smooth(t, STL2.pocketB - 0.25, STL2.pocketB + 0.1) : smooth(t, STL.phoneA - 0.15, STL.phoneA + 0.2));
    if (PART === 2 && kUp < 0.02) phoneOn = false;
  }
  // Phần 5: rút điện thoại (sáng, tin nhắn của bố) → ép vào ngực bằng hai tay (màn hình úp vào người, tối) → cất túi
  let pL = restP(-1);
  phone.glow.intensity = 0;
  if (PART === 5) {
    const S5 = STL5;
    const kU = smooth(t, S5.phoneA, S5.phoneB) * (1 - smooth(t, S5.pocketA, S5.pocketB));
    if (kU > 0.001) {
      phoneOn = true;
      const fr = (Sv: THREE.Vector3, Uv: THREE.Vector3) => { const X = nrm(Uv.clone().cross(Sv)); const U2 = nrm(Sv.clone().cross(X)); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, U2, Sv)); };
      const pocket = E.clone().add(right.clone().multiplyScalar(0.2)).add(down.clone().multiplyScalar(0.85)).add(fwd.clone().multiplyScalar(0.05));
      const front = camRel(0.05, -0.08, -0.33);
      // Che điện thoại (sửa theo chủ kênh 30.11): màn hình vẫn hướng về mắt, tay trái úp kín màn hình (tắt ánh sáng),
      // rồi hai tay kéo cả cụm xuống áp vào ngực, màn hình úp vào người — xuống hẳn dưới mép khung.
      // (Bản cũ: màn hình quay ra ngoài, tay phải xoè sau lưng máy, kẹt ở mép dưới khung.)
      const kCov = smooth(t, S5.chestA - 0.1, S5.chestA + 0.4);
      const kC = smooth(t, S5.chestB + 0.05, S5.chestB + 0.8);
      const chest = camRel(0.0, -0.36, -0.13);
      const qPocket = fr(right.clone(), down.clone()), qFront = fr(nrm(camDir(0, 0.15, 1)), camDir(0.15, 1, 0)), qChest = fr(nrm(camDir(0, -0.35, 1)), camDir(0, 1, 0.35));
      const kUp5 = smooth(t, S5.phoneA, S5.phoneB), kDn5 = smooth(t, S5.pocketA, S5.pocketB);
      PC = pocket.clone().lerp(front, kUp5).add(up.clone().multiplyScalar(0.06 * Math.sin(Math.PI * kUp5))).lerp(chest, kC).lerp(pocket, kDn5);
      PQ = qPocket.clone().slerp(qFront, kUp5).slerp(qChest, kC).slerp(qPocket, kDn5);
      const Sd = new THREE.Vector3(0, 0, 1).applyQuaternion(PQ), Ud = new THREE.Vector3(0, 1, 0).applyQuaternion(PQ), Xd = new THREE.Vector3(1, 0, 0).applyQuaternion(PQ);
      const hold: Pose = { w: PC.clone().add(Sd.clone().multiplyScalar(-0.02)).add(Xd.clone().multiplyScalar(0.032)).add(Ud.clone().multiplyScalar(-0.045)), f: nrm(Xd.clone().multiplyScalar(-1).add(Ud.clone().multiplyScalar(0.15))), n: Sd.clone(), g: 0.62, th: 0.0, per: [0.9, 1.0, 1.05, 1.1], ref: "palm" };
      pR = blend(pR, hold, smooth(t, S5.phoneA - 0.15, S5.phoneA + 0.2) * (1 - smooth(t, S5.pocketB - 0.25, S5.pocketB + 0.1)));
      // tay trái: từ dưới khung đưa lên, lòng bàn tay úp lên mặt màn hình (ngón chéo lên phải), giữ nguyên khi kéo xuống ngực
      const kL = kCov * (1 - smooth(t, S5.pocketA - 0.4, S5.pocketA));
      if (kL > 0) {
        const cover: Pose = { w: PC.clone().add(Sd.clone().multiplyScalar(0.028)).add(Ud.clone().multiplyScalar(-0.005)).add(Xd.clone().multiplyScalar(-0.006)), f: nrm(Ud.clone().add(Xd.clone().multiplyScalar(0.45))), n: Sd.clone().negate(), g: 0.22, th: 0.2, ref: "palm" };
        pL = blend(pL, cover, kL);
      }
      phone.glow.intensity = 0.45 * kUp5 * (1 - kCov);
    }
  }
  // Phần 6: rung trong túi (ánh xanh lọt qua vải hắt lên cỏ) → rút ra, màn hình lóe tin của bố → hai tay úp mặt màn hình ấn xuống bùn
  if (PART === 6) {
    const S6 = STL6;
    const kU = smooth(t, S6.phoneA, S6.phoneB);
    const pocketGlow = (Math.exp(-(((t - S6.buzz1 - 0.3) / 0.45) ** 2)) + Math.exp(-(((t - S6.buzz2 - 0.3) / 0.45) ** 2)) + (t > S6.buzz1 ? 0.35 : 0)) * (1 - kU);
    // túi áo phải: nằm sấp → túi ở sát mặt cỏ, bên phải, lùi sau mắt
    const gnd = E.clone(); gnd.y = 0.06;
    pocketLight.position.copy(gnd.clone().add(right.clone().multiplyScalar(0.22)).add(fwd.clone().multiplyScalar(0.12)));
    pocketLight.intensity = 0.8 * Math.min(1, pocketGlow);
    if (kU > 0.001) {
      phoneOn = true;
      const fr = (Sv: THREE.Vector3, Uv: THREE.Vector3) => { const X = nrm(Uv.clone().cross(Sv)); const U2 = nrm(Sv.clone().cross(X)); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, U2, Sv)); };
      const pocket = gnd.clone().add(right.clone().multiplyScalar(0.3)).add(fwd.clone().multiplyScalar(-0.25)).add(down.clone().multiplyScalar(0.1));
      const front = camRel(0.04, -0.07, -0.3);
      const kP = smooth(t, S6.pressA, S6.pressB);
      // ấn xuống bùn: phía trước, hơi trái, màn hình úp xuống đất (pháp tuyến màn hình = xuống)
      const mud = E.clone().add(fwd.clone().multiplyScalar(0.34)).add(right.clone().multiplyScalar(-0.04)); mud.y = 0.012;
      const qPocket = fr(right.clone(), down.clone()), qFront = fr(nrm(camDir(0, 0.15, 1)), camDir(0.15, 1, 0)), qMud = fr(down.clone(), fwd.clone());
      PC = pocket.clone().lerp(front, kU).add(up.clone().multiplyScalar(0.05 * Math.sin(Math.PI * kU))).lerp(mud, kP).add(up.clone().multiplyScalar(0.06 * Math.sin(Math.PI * kP)));
      PQ = qPocket.clone().slerp(qFront, kU).slerp(qMud, kP);
      const Sd = new THREE.Vector3(0, 0, 1).applyQuaternion(PQ), Ud = new THREE.Vector3(0, 1, 0).applyQuaternion(PQ), Xd = new THREE.Vector3(1, 0, 0).applyQuaternion(PQ);
      const hold: Pose = { w: PC.clone().add(Sd.clone().multiplyScalar(-0.02)).add(Xd.clone().multiplyScalar(0.032)).add(Ud.clone().multiplyScalar(-0.045)), f: nrm(Xd.clone().multiplyScalar(-1).add(Ud.clone().multiplyScalar(0.15))), n: Sd.clone(), g: 0.62, th: 0.0, per: [0.9, 1.0, 1.05, 1.1], ref: "palm" };
      pR = blend(pR, hold, smooth(t, S6.phoneA - 0.15, S6.phoneA + 0.2));
      // tay trái vào khung đúng lúc chạm: lòng bàn tay đè lên lưng máy (mặt trên khi đã úp), ấn xuống
      const kL = smooth(t, S6.pressA, S6.pressA + 0.45);
      if (kL > 0) {
        const cover: Pose = { w: PC.clone().add(Sd.clone().multiplyScalar(-0.03)).add(Ud.clone().multiplyScalar(0.02)), f: nrm(Ud.clone().add(Xd.clone().multiplyScalar(-0.3))), n: Sd.clone(), g: 0.25, th: 0.2, ref: "palm" };
        pL = blend(pL, cover, kL);
      }
      phone.glow.intensity = 0.07 * kU * (1 - smooth(t, S6.pressA, S6.pressA + 0.35)); // sát mặt đất: ánh màn hình rất yếu là đủ
    }
  } else pocketLight.intensity = 0;
  // Phần 8: tay phải đẩy cửa xe mở; bật công tắc; đập tắt; rút điện thoại đọc tin của bố (ánh màn hình là nguồn sáng duy nhất)
  if (PART === 8) {
    const S8 = STL8;
    const kd = smooth(t, S8.pushA - 0.35, S8.pushA) * (1 - smooth(t, S8.pushB, S8.pushB + 0.35));
    if (kd > 0 && CAR7_WORLD) {
      const Mx = CAR7_WORLD.clone().multiply(doorM7(doorAng8(t)));
      const hp = new THREE.Vector3(-0.78, 0.98, 0.15).applyMatrix4(Mx), outw = new THREE.Vector3(-1, 0, 0).transformDirection(Mx), fw = new THREE.Vector3(0, 0, 1).transformDirection(Mx);
      pR = blend(pR, { w: hp, f: nrm(fw.clone().add(up.clone().multiplyScalar(0.3))), n: outw, g: 0.2, th: 0.2, ref: "palm" }, kd);
    }
    const sw = (a: number, b: number) => smooth(t, a - 0.45, a) * (1 - smooth(t, b, b + 0.4));
    const ks = Math.max(sw(S8.on, S8.on + 0.15), sw(S8.slap, S8.slap + 0.15));
    if (ks > 0) {
      const tap8 = Math.exp(-(((t - S8.on) / 0.08) ** 2)) + Math.exp(-(((t - S8.slap) / 0.08) ** 2));
      const wp = new THREE.Vector3(...P(SWITCH8.x + 0.035 + 0.02 * (1 - tap8), SWITCH8.y, HOUSE8.fl + SWITCH8.h));
      pR = blend(pR, { w: wp, f: nrm(new THREE.Vector3(0, 1, 0).add(fwd.clone().multiplyScalar(0.2))), n: new THREE.Vector3(-1, 0, 0), g: 0.25, th: 0.2, ref: "palm" }, ks);
    }
    const kU = smooth(t, S8.phoneA, S8.phoneB);
    if (kU > 0.001) {
      phoneOn = true;
      const fr = (Sv: THREE.Vector3, Uv: THREE.Vector3) => { const X = nrm(Uv.clone().cross(Sv)); const U2 = nrm(Sv.clone().cross(X)); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, U2, Sv)); };
      const pocket = E.clone().add(right.clone().multiplyScalar(0.2)).add(down.clone().multiplyScalar(0.85)).add(fwd.clone().multiplyScalar(0.05));
      const front = camRel(0.1, -0.15, -0.34).lerp(camRel(0.16, -0.27, -0.3), smooth(t, S8.eyesA, S8.knock)); // ngẩng lên: điện thoại tụt xuống góc phải dưới
      PC = pocket.clone().lerp(front, kU).add(up.clone().multiplyScalar(0.06 * Math.sin(Math.PI * kU)));
      PQ = fr(right.clone(), down.clone()).slerp(fr(nrm(camDir(0, 0.15, 1)), camDir(0.15, 1, 0)), kU);
      const Sd = new THREE.Vector3(0, 0, 1).applyQuaternion(PQ), Ud = new THREE.Vector3(0, 1, 0).applyQuaternion(PQ), Xd = new THREE.Vector3(1, 0, 0).applyQuaternion(PQ);
      pR = blend(pR, { w: PC.clone().add(Sd.clone().multiplyScalar(-0.02)).add(Xd.clone().multiplyScalar(0.032)).add(Ud.clone().multiplyScalar(-0.045)), f: nrm(Xd.clone().multiplyScalar(-1).add(Ud.clone().multiplyScalar(0.15))), n: Sd.clone(), g: 0.62, th: 0.0, per: [0.9, 1.0, 1.05, 1.1], ref: "palm" }, smooth(t, S8.phoneA - 0.15, S8.phoneA + 0.2));
      phone.glow.intensity = 0.35 * kU;
    }
  }
  const poleL = down.clone().multiplyScalar(0.4).add(right.clone().multiplyScalar(-1)).add(fwd.clone().multiplyScalar(-0.35));
  const poleR = down.clone().multiplyScalar(0.4).add(right.clone().multiplyScalar(1)).add(fwd.clone().multiplyScalar(-0.35));
  if (sitK > 0) for (const side of ["Left", "Right"]) { // ngồi: đùi ra trước, cẳng chân thẳng xuống
    const up = primary[side + "UpLeg"], leg = primary[side + "Leg"], foot = primary[side + "Foot"];
    if (!up || !leg || !foot) continue;
    const hip = wpos(up);
    const knee = hip.clone().add(down.clone().multiplyScalar(0.44 * (1 - sitK))).add(fwd.clone().multiplyScalar(0.44 * sitK)).add(right.clone().multiplyScalar((side === "Left" ? -0.05 : 0.05) * sitK));
    aim(up, leg, knee);
    aim(leg, foot, knee.clone().add(down.clone().multiplyScalar(0.42)).add(fwd.clone().multiplyScalar(0.05 * sitK)));
    g.updateMatrixWorld(true);
  }
  if (pL7) pL = pL7;
  place(L, pL, poleL);
  place(R, pR, poleR);
  syncDup();
  g.updateMatrixWorld(true);
  // da tay: gần đèn đường thì tối bớt để tay không cháy trắng, bóng ngón tay rõ
  { const hd = P(LAMP.x, LAMP.headY, LAMP.headH); const d = wpos(R.hand).distanceTo(new THREE.Vector3(...hd));
    const k = Math.min(1, Math.max(0.15, Math.pow(d / 14, 1.6)));
    const kb = PART >= 3 ? Math.max(0.22, k) : k, cool = PART >= 3 ? 1 + 0.9 * (1 - kb) : 1; // Phần 3: tay giơ cao sát đèn natri → bớt đỏ cam (pha ánh trăng)
    rig.skinMats.forEach((m) => { m.color.setRGB(0.5 * kb / cool, 0.48 * kb, 0.46 * kb * cool); m.specularIntensity = 0.25 * kb; }); }
  phone.g.visible = phoneOn; phone.glow.visible = phone.glow.intensity > 0.0005; pocketLight.visible = pocketLight.intensity > 0.0005;
  phone.g.position.copy(PC); phone.g.quaternion.copy(PQ);
  (phone.scr.material as THREE.MeshBasicMaterial).map = PART === 8 ? phone.msg8 : PART === 6 ? phone.msg6 : PART === 5 ? phone.msg : PART === 2 ? (t >= STL2.hang ? phone.ended : phone.call) : t >= STL.dial ? phone.call : phone.home;
  return <group><primitive object={g} /><primitive object={phone.g} /><primitive object={pocketLight} /></group>;
};

// bầu trời: sáng nhẹ ở chân trời (sương + ánh thị trấn xa) để hàng cây và bù nhìn hiện thành bóng đen
const SkyDome: React.FC = () => {
  const tex = useMemo(() => canvasTex(4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#05070d"); g.addColorStop(0.55, "#0f1626"); g.addColorStop(0.82, "#26324a"); g.addColorStop(1, "#33405a");
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  }), []);
  return <mesh scale={380}><sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2 + 0.05]} /><meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>;
};

// ---------------------------------------------------------------- khung chính
export const ScarecrowStopRaw: React.FC<{ at?: number; probe?: number[]; zoom?: number; part?: number }> = ({ at, probe, zoom, part }) => {
  ZOOM = zoom ?? 0;
  PART = part ?? 1;
  const assets = useAssets();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / STOP_FPS;
  return (
    <AbsoluteFill style={{ background: "#0a0f18" }}>
      {assets && <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 400 }} shadows>
        <CameraRig t={t} />
        {/* trời đêm có trăng mờ sau sương: ánh xanh lạnh rất yếu */}
        <hemisphereLight args={["#4a5d80", "#121410", 0.9 * amb8(t)]} />
        <directionalLight position={[-40, 70, 160]} color="#a9bddf" intensity={1.5 * amb8(t)} />
        <SkyDome />
        <mesh position={[-110, 95, 240]}><sphereGeometry args={[5, 16, 12]} /><meshBasicMaterial color={new THREE.Color("#d8d2b8").multiplyScalar(1.3)} fog={false} toneMapped={false} /></mesh>
        <Ground />
        <Tufts />
        <Forest trees={assets.trees} />
        <Shelter src={assets.stand} />
        <StopPole />
        <Ellerby />
        <Lamp t={t} src={assets.light} />
        <Mill src={assets.mill} />
        <Moths t={t} />
        <Windmills t={t} />
        {PART === 1 && <Bus t={t} />}
        {(PART === 3 || PART === 4) && assets.car && <Car3 t={t} src={assets.car} />}
        {PART >= 7 && assets.car && <Car7 t={t} src={assets.car} />}
        {PART === 8 && <House8 t={t} />}
        <Scarecrow src={assets.scare} t={t} />
        <BodyRig t={t} src={assets.body} phoneSrc={assets.phone} />
      </ThreeCanvas>}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.5) 100%)", pointerEvents: "none" }} />
      {glare3(t) > 0 && <AbsoluteFill style={{ background: "radial-gradient(circle at 42% 44%, rgba(255,250,236,1) 0%, rgba(255,246,226,.92) 45%, rgba(240,236,220,.8) 100%)", opacity: glare3(t), pointerEvents: "none" }} />}
      <div style={{ position: "absolute", left: 40, top: 30, color: "rgba(255,255,255,.85)", font: "600 34px 'DejaVu Sans Mono', monospace", opacity: PART === 1 && t < 2.0 ? 1 : 0 }}>11:41 PM</div>
    </AbsoluteFill>
  );
};
