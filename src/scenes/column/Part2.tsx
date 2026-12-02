// The Column · Phần 2 "LUẬT CỦA CỘT" (H2.01–H2.09, ~24,6 s) — phong cách A (3D hoạt hình có viền, áo sọc tù nhân).
// TÔI ngửa nhìn lỗ trần: người tầng trên quát, chiếc đĩa rơi xuyên lỗ. ABEL nói "họ ném thứ họ không ăn".
// TÔI bò tới mép lỗ, rọi đèn pin xuống: một bàn tay tù nhân bám mép lỗ từ bên dưới. ABEL đứng dậy, bước tới, nắm cổ tay TÔI
// ("Light makes friends you don't want"), TÔI đẩy ông ra. ABEL giơ 3 ngón: ba luật. Tường rung, xích tụt xuống, đèn đỏ nháy,
// đồng hồ 90 giây. Sơ đồ: locations/column/plan.json. Toạ độ cảnh như Cell.tsx (x Đông, y lên, z Nam; yaw 0 nhìn −z).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, Blob, F, HH, HIPJ, Part, PK_A, SKIN_ME, ToonHand, ToonMan, W, kf, omat, sec, talk, tmat, useConc, bmatX, type Look, type Pose } from "./Toon";
import { G } from "../../character/materials";
import { Defs, NS } from "../../stile2/Neu";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);

export const P2_FPS = 30;
// scripts/column_p2_assets.py đọc khối này bằng regex (JSON)
export const CTL2 = {
  "dur": 23.0,
  "plateA": 0.35,
  "line1": 0.1, "line2": 3.0, "line3": 6.0, "line4": 8.35, "line5": 12.25, "line6": 14.1, "line7": 19.95,
  "standA": 4.7, "walkA": 5.2, "walkB": 7.6,
  "handA": 5.6, "handB": 6.3, "beamA": 5.7, "beamB": 7.9,
  "grabA": 8.0, "shoveA": 12.0, "shoveB": 12.7,
  "fingers1": 14.5, "fingers2": 15.6, "fingers3": 16.6,
  "shakeA": 18.1, "chainA": 18.5, "lampA": 18.9, "clockA": 19.2, "rimA": 20.0, "rimB": 20.8
};
const C = CTL2;
export const COLP2_DURATION_S = C.dur;

// ---------------------------------------------------------------- ABEL
const BENCH_HIP: V3 = [-1.0, 0.53, 3.15];
const PATH: V3[] = [[-1.0, 0, 3.15], [-0.9, 0, 2.4], [0.3, 0, 2.2], [1.1, 0, 1.85]];
const REST: V3 = [1.1, 0, 1.85];
const STAND_Y = 0.8;
const pathAt = (u: number): V3 => {
  const seg = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[2] - PATH[i][2]));
  const tot = seg.reduce((a, b) => a + b, 0); let d = u * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = Math.min(1, d / seg[i]); return [lerp(PATH[i][0], PATH[i + 1][0], k), 0, lerp(PATH[i][2], PATH[i + 1][2], k)]; } d -= seg[i]; }
  return REST;
};
const ABEL_SC = 0.92;
const abelState = (t: number) => {
  const stand = smooth(t, C.standA, C.walkA);
  const walkU = smooth(t, C.walkA, C.walkB);
  const walking = t > C.walkA && t < C.walkB + 0.2;
  const pp = pathAt(walkU);
  // đẩy lùi
  const sh = smooth(t, C.shoveA, C.shoveB);
  const rimK = smooth(t, C.rimA, C.rimB);
  const back: V3 = [REST[0] + 0.45 * sh, 0, REST[2] + 0.5 * sh];
  const rimP: V3 = [1.2, 0, 1.45];
  const x = lerp(lerp(BENCH_HIP[0], pp[0], stand), 0, 0) + (t > C.walkB ? (back[0] - REST[0]) : 0) + (rimP[0] - back[0]) * rimK;
  const z = lerp(BENCH_HIP[2], pp[2], stand) + (t > C.walkB ? (back[2] - REST[2]) : 0) + (rimP[2] - back[2]) * rimK;
  const y = lerp(0.53, STAND_Y - 0.02 * Math.abs(Math.sin((t - C.walkA) * 3.8)) * (walking ? 1 : 0), stand);
  const hip: V3 = [x, y, z];
  // hướng: lúc đứng dậy quay về hướng đi; tới nơi quay về TÔI; lúc ra mép quay về −z
  const cam = camPos(t);
  const toMe = Math.atan2(cam[0] - x, cam[2] - z);
  const hd = pp[0] === PATH[0][0] ? 0 : Math.atan2(pp[0] - pathAt(Math.max(0, walkU - 0.04))[0], pp[2] - pathAt(Math.max(0, walkU - 0.04))[2]);
  const faceBench = Math.atan2(0.5 - x, 1.5 - z);
  let ry = lerp(faceBench, hd, smooth(t, C.standA, C.standA + 0.7));
  ry = lerp(ry, toMe, smooth(t, C.walkB - 1.0, C.walkB));
  ry = lerp(ry, Math.PI, rimK);
  return { hip, ry, stand, walking, walkU, sh, rimK };
};
const lerpAng = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
void lerpAng;

// IK số cho tay phải ABEL (3 bậc tự do), đủ để nắm cổ tay TÔI
const fkHand = (hip: V3, ry: number, lean: number, twist: number, a: V3) => {
  const m = new THREE.Matrix4().makeTranslation(hip[0], hip[1] - HIPJ * ABEL_SC, hip[2])
    .multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(ABEL_SC, ABEL_SC, ABEL_SC))
    .multiply(new THREE.Matrix4().makeTranslation(0, HIPJ, 0))
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, twist, 0)))
    .multiply(new THREE.Matrix4().makeTranslation(-0.19, 0.46, 0))
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a[0], 0, a[1])))
    .multiply(new THREE.Matrix4().makeTranslation(0, -0.3, 0))
    .multiply(new THREE.Matrix4().makeRotationX(a[2]))
    .multiply(new THREE.Matrix4().makeTranslation(0, -0.31, 0));
  return new THREE.Vector3().setFromMatrixPosition(m);
};
const ikArm = (target: THREE.Vector3, hip: V3, ry: number, lean: number, twist: number): V3 => {
  let a: V3 = [-1.2, -0.2, -0.9];
  let best = fkHand(hip, ry, lean, twist, a).distanceTo(target);
  let step = 0.5;
  for (let it = 0; it < 90; it++) {
    let moved = false;
    for (let i = 0; i < 3; i++) for (const s of [step, -step]) {
      const b: V3 = [...a] as V3; b[i] += s;
      if (i === 2) b[2] = Math.min(0, Math.max(-2.4, b[2]));
      const d = fkHand(hip, ry, lean, twist, b).distanceTo(target);
      if (d < best - 1e-5) { best = d; a = b; moved = true; }
    }
    if (!moved) step *= 0.6;
    if (step < 1e-3) break;
  }
  return a;
};

// ---------------------------------------------------------------- máy quay
const SEAT: V3 = [0.5, 0.95, 2.05];
const PRONE: V3 = [0.4, 0.22, 1.02];
const KNEEL: V3 = [0.0, 0.85, 1.95];
const camPos = (t: number): V3 => {
  const k = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  let p = k(SEAT, [0.5, 0.95, 1.8], smooth(t, 0, 0.6));
  p = k(p, PRONE, smooth(t, 4.7, 5.5));
  p = k(p, KNEEL, smooth(t, 7.8, 8.5));
    return p;
};
const plateAt = (t: number): V3 => {
  const held: V3 = [0.45, 4.15, -1.25];
  if (t < C.plateA) return held;
  const u = smooth(t, C.plateA, C.plateA + 0.5);
  const fall = Math.max(0, t - (C.plateA + 0.2));
  return [lerp(0.45, 0.5, u), 4.15 - 5.2 * fall * fall, lerp(-1.25, 1.05, u)];
};
const abelHead = (t: number): V3 => { const s = abelState(t); return [s.hip[0], s.hip[1] + 0.74 * ABEL_SC, s.hip[2]]; };
const camTarget = (t: number): V3 => {
  const mix = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  const T0: V3 = [0.4, 4.0, -1.45];
  const pl = plateAt(t); const plc: V3 = [pl[0], Math.max(pl[1], 0.8), pl[2]];
  const bench: V3 = [-1.0, 1.05, 3.15];
  const hole: V3 = [0.4, -3.3, -1.2];
  let tg = mix(T0, plc, smooth(t, 0.4, 0.8));
  tg = mix(tg, bench, smooth(t, 2.5, 3.0));
  tg = mix(tg, hole, smooth(t, 5.2, 5.7));
  tg = mix(tg, abelHead(t), smooth(t, 7.8, 8.2));
  tg = mix(tg, [3.3, 2.0, 0.5], smooth(t, 18.1, 18.5) * (1 - smooth(t, 18.7, 19.0)));
  tg = mix(tg, [-1.6, 2.2, -3.36], smooth(t, 18.9, 19.2) * (1 - smooth(t, 19.5, 19.9)));
  tg = mix(tg, abelHead(t), smooth(t, 19.5, 19.9) * (1 - smooth(t, 21.9, 22.4)));
  tg = mix(tg, [1.2, -2.0, 0.2], smooth(t, 21.9, 22.6));
  return tg;
};
export const camAt2 = (t: number) => {
  const shake = smooth(t, C.shakeA, C.shakeA + 0.25) * (1 - smooth(t, 22.2, 23.0));
  const pos = camPos(t);
  const tg = camTarget(t);
  const sx = Math.sin(t * 47) * 0.008 * shake, sy = Math.sin(t * 61 + 1) * 0.012 * shake;
  const fl0 = Math.exp(-(((t - 1.3) / 0.12) ** 2));
  const p: V3 = [pos[0] + sx, pos[1] + Math.sin(t * 1.5) * 0.004 + sy - 0.05 * fl0, pos[2]];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const fl = Math.exp(-(((t - 1.3) / 0.12) ** 2));
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 0.9) * 0.3 - 8 * fl;
  const pitch = (Math.asin(f.y) * 180) / Math.PI + Math.sin(t * 1.1 + 1) * 0.4 + 7 * fl;
  const roll = Math.sin(t * 39) * 1.3 * shake + (t > 7.95 && t < 8.5 ? Math.sin((t - 7.95) * Math.PI / 0.55) * 4 : 0) + (t > 11.95 && t < 12.9 ? Math.sin((t - 11.95) * Math.PI / 0.95) * 5 : 0) - 3 * fl;
  return { pos: p, yaw, pitch, roll };
};
const camM2 = (t: number) => {
  const c = camAt2(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig2: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt2(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- vật thể
const Plate: React.FC<{ t: number }> = ({ t }) => {
  const p = plateAt(t);
  if (p[1] < -14) return null;
  const sp = Math.max(0, t - C.plateA) * 9;
  return <group position={p} rotation={[0.4 + sp * 0.3, sp, 0.25]}>
    <Part g={G.cylT(0.15, 0.1, 0.03)} c="#9aa3a6" ow={0.008} />
    <Part g={G.cylT(0.1, 0.1, 0.034)} c="#6c7578" p={[0, 0.004, 0]} ow={0} />
  </group>;
};
const Chains: React.FC<{ t: number }> = ({ t }) => {
  const a = smooth(t, C.chainA, C.chainA + 0.5);
  const tor = useMemo(() => G.torus(0.04, 0.012, Math.PI * 2), []);
  if (a < 0.01) return null;
  const off = ((t - C.chainA) * 0.9) % 0.12;
  const links: React.ReactNode[] = [];
  const cs: [number, number][] = [[1.0, 1.0], [-1.0, 1.0], [1.0, -1.0], [-1.0, -1.0]];
  cs.forEach(([cx, cz], ci) => {
    for (let i = 0; i < 38; i++) {
      const y = 3.2 - i * 0.12 - off;
      if (y > 3.0 || y < -0.3) continue;
      links.push(<group key={`${ci}-${i}`} position={[cx, y, cz]} rotation={[0, (i % 2) * Math.PI / 2, 0]} scale={a}>
        <mesh geometry={tor} material={tmat("#4d5356")} /><mesh geometry={tor} material={omat(0.008)} />
      </group>);
    }
  });
  return <>{links}</>;
};
const Dust: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const a = smooth(t, C.shakeA, C.shakeA + 0.4) * (1 - smooth(t, 22.2, 23.0));
  if (a < 0.02) return null;
  const ps: React.ReactNode[] = [];
  for (let i = 0; i < 46; i++) {
    const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1, r2 = (Math.sin(i * 78.233) * 12345.678) % 1, r3 = (Math.sin(i * 39.346) * 9876.54) % 1;
    const x = Math.abs(r1) * 5.6 - 2.6, z = Math.abs(r2) * 5.0 - 1.6, ph = Math.abs(r3);
    const y = 2.9 - (((t - C.shakeA) * 0.7 + ph * 2.8) % 2.8);
    ps.push(<mesh key={i} position={[x, y, z]} material={bmatX("#b9b4a6", 1)}><boxGeometry args={[0.014, 0.014, 0.014]} /></mesh>);
  }
  for (let i = 0; i < 26; i++) {
    const r1 = Math.abs(Math.sin(i * 5.17) * 977.1) % 1, r2 = Math.abs(Math.sin(i * 9.31) * 631.3) % 1, r3 = Math.abs(Math.sin(i * 3.77) * 411.9) % 1;
    const y = cam[1] + 1.2 - (((t - C.shakeA) * 0.6 + r3 * 1.6) % 1.6);
    ps.push(<mesh key={`n${i}`} position={[cam[0] + (r1 - 0.5) * 1.2, y, cam[2] + (r2 - 0.8) * 1.0]} material={bmatX("#c9c4b4", 1)}><boxGeometry args={[0.012, 0.012, 0.012]} /></mesh>);
  }
  return <>{ps}</>;
};
// bàn tay tù nhân bám mép lỗ từ bên dưới (tầng 47 trèo lên)
const RimHand: React.FC<{ t: number }> = ({ t }) => {
  const a = smooth(t, C.handA, C.handA + 0.4) * (1 - smooth(t, C.handB, C.handB + 0.25));
  if (a < 0.01) return null;
  // bàn tay nhỏ bám mép lỗ của tầng dưới (rim phía Bắc, sàn tầng −1 ở y −3,4), không có tay áo / cánh tay
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.15, 0, 0));
  return <group position={[0.4, -3.36 - (1 - a) * 0.25, -1.28 + (1 - a) * 0.3]} scale={3.2} rotation={[0, 0.2 + Math.sin(t * 9) * 0.05, 0]}>
    <Blob c={SKIN_ME} s={[0.052, 0.034, 0.05]} ow={0.006} />
    {[-0.033, -0.011, 0.011, 0.033].map((x, i) => <Blob key={i} c={SKIN_ME} p={[x, 0.01, -0.045]} s={[0.014, 0.014, 0.022]} ow={0.004} />)}
    <Blob c={SKIN_ME} p={[0.058, 0.0, 0.0]} s={[0.014, 0.014, 0.03]} r={[0, 0.5, 0]} ow={0.004} />
  </group>;
};
const RedLamp: React.FC<{ t: number }> = ({ t }) => {
  if (t < C.lampA) return null;
  const on = Math.floor((t - C.lampA) * 3.2) % 2 === 0;
  return <mesh position={[3.3, 2.25, 0.5]} material={bmatX("#ff2a1f", on ? 2.2 : 0.18)}><boxGeometry args={[0.04, 0.16, 0.16]} /></mesh>;
};

// ---------------------------------------------------------------- thế giới
const lookUp: Look = { ...PK_A, skin: "#c98f6b", hair: "#3a2a20", hairStyle: "tousled", beard: "#3a2a20", eye: 1.05, brow: 1 };
const ME_LOOK: Look = { skin: SKIN_ME, hair: "#2a1f1a", hairStyle: "bald", stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2a2420", iris: "#4a3a2a", eye: 1, brow: 1 };

const RKEYS = [[0, 1260, 700, -26], [0.5, 1260, 700, -26], [1.0, 1440, 1400, -20], [5.0, 1440, 1400, -20], [5.6, 1240, 800, -22], [7.8, 1240, 800, -22], [8.2, 1180, 780, -20], [11.8, 1180, 780, -20], [12.9, 1400, 1400, -20], [23, 1400, 1400, -20]];
const beamK = (t: number) => sec(t, C.beamA - 0.1, C.beamB - 0.2);
// đầu đèn pin (toạ độ pixel 1920×1080) — tính trong không gian nhìn, không phụ thuộc camera
const FWD = 0.23; // đầu đèn cách bàn tay (m) theo hướng nhìn
const headPx = (t: number) => {
  const brea = Math.sin(t * 1.5) * 4;
  const [rx0, ry0] = kf(t, RKEYS);
  const dep = 0.46 - 0.1 * smooth(t, 4.9, 5.5) * (1 - smooth(t, 7.9, 8.4));
  const x = ((rx0 - W / 2) * dep) / F, y = -((ry0 + brea * 0.4 - HH / 2) * dep) / F + 0.03;
  const d = dep + FWD * Math.cos(0.2);
  const yy = y - FWD * Math.sin(0.2);
  return { x: W / 2 + (F * x) / d, y: HH / 2 - (F * yy) / d };
};
// bàn tay phải cầm đèn pin kiểu nắm búa, nhìn từ phía sau: thân đèn chĩa ra trước, 4 ngón ôm, ngón cái bấm công tắc
export const FlashHand: React.FC<{ pos: THREE.Vector3; q: THREE.Quaternion; press: number; on: number }> = ({ pos, q, press, on }) => {
  const fz = [-0.06, -0.085, -0.11, -0.135];
  return (
    <group position={pos} quaternion={q}>
      <Part g={G.capsule(0.043, 0.5)} c="#e6e3d6" st="#1c1f22" p={[0.01, -0.32, 0.16]} r={[-0.5, 0, 0]} ow={0.007} />
      <Part g={G.capsule(0.033, 0.05)} c={SKIN_ME} p={[0, -0.075, 0.03]} r={[-0.5, 0, 0]} ow={0.006} />
      <Blob c={SKIN_ME} s={[0.046, 0.04, 0.05]} p={[0, 0, 0.0]} ow={0.006} />
      <group rotation={[-0.2, 0, 0]}>
        <Part g={G.capsule(0.021, 0.2)} c="#2c3033" p={[0, 0.0, -0.1]} r={[Math.PI / 2, 0, 0]} ow={0.005} />
        <Part g={G.cylT(0.038, 0.024, 0.06)} c="#3b4146" p={[0, 0, -0.215]} r={[Math.PI / 2, 0, 0]} ow={0.005} />
        <mesh position={[0, 0, -0.247]} rotation={[Math.PI / 2, 0, 0]} material={bmatX("#fff6d2", 0.4 + 1.2 * on)}><cylinderGeometry args={[0.033, 0.033, 0.004, 16]} /></mesh>
        {fz.map((z, i) => <Part key={i} g={G.capsule(0.0125, 0.045)} c={SKIN_ME} p={[0.0, 0.032, z]} r={[0, 0, Math.PI / 2 - 0.15]} ow={0.004} />)}
        <Part g={G.capsule(0.0135, 0.06)} c={SKIN_ME} p={[-0.03, 0.04, -0.045 - 0.012 * press]} r={[Math.PI / 2, 0, 0.3]} ow={0.004} />
        <Part g={G.box(0.016, 0.01, 0.022)} c="#c9d2d6" p={[0.0, 0.026, -0.1 + 0.0]} ow={0.003} />
      </group>
    </group>
  );
};
const World: React.FC<{ t: number }> = ({ t }) => {
  const { c: cam, q, m } = camM2(t);
  const inv = useMemo(() => m.clone().invert(), [t]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = (w: V3) => v3(w).applyMatrix4(inv); void view;
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);

  // ----- ABEL
  const st = abelState(t);
  const spk = Math.max(talk(t, C.line2 + 0.1, C.line2 + 2.4), talk(t, C.line4 + 0.1, C.line4 + 3.4), talk(t, C.line6 + 0.1, C.line6 + 5.3), talk(t, C.line7 + 0.1, C.line7 + 2.8));
  const br = Math.sin(t * 1.6);
  const walkPh = (t - C.walkA) * 6.3;
  const wk = st.walking ? Math.sin(walkPh) : 0, wc = st.walking ? Math.cos(walkPh) : 0;
  const leg = (s: 1 | -1) => st.walking
    ? [-s * 0.55 * wk, 0, 0.7 * Math.max(0, s * wc), s * 0.0]
    : [0, 0, 0, 0];
  const seated = 1 - st.stand;
  const lR0 = st.walking ? leg(1) : [0, 0, 0, 0], lL0 = st.walking ? leg(-1) : [0, 0, 0, 0];
  const lR = [lerp(lR0[0], -1.5, seated), lerp(-0.06, -0.06, 0), lerp(lR0[2], 1.55, seated), lR0[3]];
  const lL = [lerp(lL0[0], -1.5, seated), 0.06, lerp(lL0[2], 1.55, seated), lL0[3]];
  // người đứng/thoại: tay
  const grab = smooth(t, C.grabA - 0.3, C.grabA) * (1 - smooth(t, C.shoveA - 0.05, C.shoveA + 0.25));
  const fingers = 3;
  const raise3 = smooth(t, C.line6 + 0.1, C.line6 + 0.5) * (1 - smooth(t, C.line6 + 5.4, C.line6 + 5.9));
  const cx = cam.pos;
  // điểm nắm cổ tay: 0,5 m trước máy quay, hướng vai ABEL
  const sho: V3 = [st.hip[0], st.hip[1] + 0.4, st.hip[2]];
  const dirV = new THREE.Vector3(sho[0] - cx[0], sho[1] - cx[1] - 0.15, sho[2] - cx[2]).normalize();
  const Gp = v3(cx).addScaledVector(dirV, 0.5);
  const lean = 0.1 + br * 0.015 + 0.15 * grab - 0.2 * smooth(t, C.shoveA, C.shoveB) * (1 - smooth(t, C.shoveB, C.shoveB + 0.6));
  const ikA = ikArm(Gp, st.hip, st.ry, lean, 0);
  const aRidle: V3 = [lerp(-0.3, -0.8, spk > 0 ? 1 : 0) + Math.sin(t * 2.2) * 0.04, -0.12, lerp(-0.5, -1.0, spk > 0 ? 1 : 0)];
  const aRraise: V3 = [-2.0, -0.35, -1.05 + Math.sin(t * 7) * 0.03];
  const aRgrab: V3 = ikA;
  let aR: V3 = aRidle.map((v, i) => lerp(v, aRraise[i], raise3)) as V3;
  aR = aR.map((v, i) => lerp(v, aRgrab[i], grab)) as V3;
  const sh = smooth(t, C.shoveA, C.shoveB) * (1 - smooth(t, C.shoveB, C.shoveB + 0.6));
  aR = aR.map((v, i) => lerp(v, [-0.9, -0.5, -0.3][i], sh)) as V3;
  const rimK = st.rimK;
  const abel: Partial<Pose> = {
    lean: lean + (seated > 0.5 ? 0.1 : 0) - rimK * 0.25 + (st.walking ? 0.05 : 0),
    twist: Math.sin(t * 0.7) * 0.05,
    hx: 0.05 + (rimK > 0.4 ? 0.35 : 0) + (spk > 0 ? Math.sin(t * 6) * 0.05 : 0), hy: Math.sin(t * 0.8) * 0.12, hz: Math.sin(t * 0.6) * 0.05 + (spk > 0 ? Math.sin(t * 4) * 0.06 : 0),
    aR, aL: [st.walking ? 0.55 * wk : -0.35 + (spk > 0 ? Math.sin(t * 5) * 0.25 : 0) - sh * 0.5, 0.12 + (spk > 0 ? 0.2 : 0), st.walking ? -0.3 : -0.8],
    lR, lL,
    fingers: raise3 > 0.5 ? fingers : 0,
    mouth: spk, blink: (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [Math.sin(t * 1.3) * 0.4, -0.1], brows: spk > 0 ? 0.6 + 0.4 * Math.sin(t * 3) : 0.15,
    knife: 0,
  };
  // ----- người tầng trên (quát, ném đĩa)
  const upVis = sec(t, 0.0, 2.7);
  const upP: V3 = [0.45, 3.4, -1.45];
  const ryy = -0.3;
  const fwd = new THREE.Vector3(Math.sin(ryy), 0, Math.cos(ryy));
  const sw = Math.sin(t * 2.4);
  const upper = upVis > 0.01 ? <ToonMan look={lookUp} hip={[upP[0] - fwd.x * (1 - upVis) * 0.9, upP[1] + HIPJ * 0.92 - (1 - upVis) * 0.4, upP[2] - fwd.z * (1 - upVis) * 0.9]} ry={ryy} pose={{
    lean: 0.55 + sw * 0.05 - smooth(t, 0.4, 0.8) * 0.15, hx: 0.55, hy: sw * 0.2, hz: sw * 0.08,
    aR: [lerp(-1.8, -0.4, smooth(t, 0.35, 0.65)), -0.2, -0.4], aL: [-1.3 + sw * 0.5, 0.2, -0.5], mouth: talk(t, 0.3, 2.9), brows: -0.5, eye: [0, -0.8],
  }} /> : null;
  // ----- tay TÔI
  const brea = Math.sin(t * 1.5) * 4, trem = Math.sin(t * 9) * 1.2;
  const [rx0, ry0, ra0] = kf(t, RKEYS);
  const dep = 0.46 - 0.1 * smooth(t, 4.9, 5.5) * (1 - smooth(t, 7.9, 8.4));
  const rvCam = scr(rx0, ry0 + brea * 0.4 + trem * (t > 9 ? 1 : 0), dep);
  const rv = rvCam.lerp(toW(Gp.clone()).multiplyScalar(0).add(Gp.clone().applyMatrix4(inv)), grab * (1 - smooth(t, C.shoveA - 0.05, C.shoveA + 0.25)));
  const [lx0, ly0] = kf(t, [[0, 420, 1400], [4.8, 420, 1400], [5.5, 560, 1050], [8.0, 560, 1050], [8.6, 420, 1400], [11.7, 420, 1400], [12.1, 780, 800], [12.7, 780, 800], [13.3, 420, 1400], [23, 420, 1400]]);
  const lv = scr(lx0, ly0 + brea * 0.5, dep);
  const mk = (v: THREE.Vector3, ang: number) => ({ pos: toW(v), q: q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -deg(ang), "ZXY"))) });
  const Rh = mk(rv, ra0);
  
  const Lh = mk(lv, 14);
  // hai tay đẩy ngực ABEL (13,0–13,7)
  const push = smooth(t, C.shoveA - 0.2, C.shoveA + 0.1) * (1 - smooth(t, C.shoveB - 0.1, C.shoveB + 0.4));
  const chest = v3([st.hip[0], st.hip[1] + 0.4, st.hip[2]]);
  const toChest = chest.clone().sub(v3(cx)).normalize();
  const pushPos = (s: number) => v3(cx).addScaledVector(toChest, lerp(0.4, 0.6, push)).add(new THREE.Vector3(Math.cos(deg(cam.yaw)), 0, -Math.sin(deg(cam.yaw))).multiplyScalar(s * 0.1));
  const rPush = lerp(0, 1, push);
  const Rpos = rv.clone().applyMatrix4(m).lerp(pushPos(0.1), rPush);
  const Lpos = Lh.pos.clone().lerp(pushPos(-0.1), push);
  // chân TÔI (khi ngồi)
  const sitK = smooth(t, 0, 0.1);
  const fy = deg(cam.yaw) + Math.PI;
  const fwdv = new THREE.Vector3(-Math.sin(deg(cam.yaw)), 0, -Math.cos(deg(cam.yaw)));
  void sitK;
  const showLegs = t < 5.6;
  const mePose: Partial<Pose> = { lean: 0.05, lR: [-1.25, -0.07, 0.6], lL: [-1.2, 0.07, 0.75] };
  return <>
    {showLegs && <ToonMan look={ME_LOOK} pose={mePose} hip={[cam.pos[0] - fwdv.x * 0.12, 0.13, cam.pos[2] - fwdv.z * 0.12]} ry={fy} body />}
    <ToonMan look={ABEL} pose={abel} hip={st.hip} ry={st.ry} />
    {upper}
    <Plate t={t} /><Chains t={t} /><Dust t={t} cam={cam.pos} /><RimHand t={t} /><RedLamp t={t} />
    <ToonHand pos={Lpos} q={Lh.q} curl={0.5} side={-1} />
    {t > 4.9 && t < 7.95
      ? <FlashHand pos={Rpos} q={q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.15, 0)))} press={Math.max(0, 1 - Math.abs(t - C.beamA) * 5)} on={sec(t, C.beamA - 0.05, C.beamB - 0.2)} />
      : <ToonHand pos={Rpos} q={Rh.q} curl={0.9} side={1} hold />}
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m, c } = camM2(t);
  const inv = m.clone().invert();
  const pr = (q: V3) => { const v = v3(q).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (F * v.x) / d, y: HH / 2 - (F * v.y) / d, d }; };
  const beam = sec(t, C.beamA, C.beamB - 0.3);
  const bp = pr([0.4, -3.3, -1.2]);
  const hp = headPx(t);
  const lampOn = t >= C.lampA && Math.floor((t - C.lampA) * 3.2) % 2 === 0;
  const lp = pr([3.3, 2.25, 0.5]);
  const cp = pr([-1.6, 2.2, -3.36]);
  const n = Math.max(0, 90 - Math.floor(Math.max(0, t - C.clockA)));
  const clockOn = t >= C.clockA && cp.d > 0;
  const dark = 0.3 + (smooth(t, C.lampA, C.lampA + 2) * 0.1);
  const px = (w: number) => (F * w) / Math.max(0.5, cp.d);
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Defs s={NS.gouache} />
      {beam > 0.02 && bp.d > 0 && <polygon points={`${hp.x - 14},${hp.y + 2} ${hp.x + 14},${hp.y - 2} ${bp.x + 230},${bp.y + 90} ${bp.x - 230},${bp.y - 70}`} fill="#fff4cc" opacity={beam * 0.22} style={{ mixBlendMode: "screen" }} />}
      {beam > 0.02 && bp.d > 0 && <ellipse cx={bp.x} cy={bp.y} rx={300} ry={270} fill="url(#cone)" style={{ mixBlendMode: "screen" }} opacity={beam * (0.55 + 0.08 * Math.sin(t * 40))} />}
      {lampOn && lp.d > 0 && <ellipse cx={lp.x} cy={lp.y} rx={px(0.5)} ry={px(0.5)} fill="#ff2a1f" opacity={0.22} style={{ mixBlendMode: "screen" }} />}
      {clockOn && (
        <g transform={`translate(${cp.x},${cp.y})`}>
          <rect x={-px(0.5)} y={-px(0.22)} width={px(1.0)} height={px(0.44)} rx={px(0.03)} fill="#0b0c0d" stroke="#2d2622" strokeWidth={px(0.03)} />
          <text x={0} y={px(0.13)} textAnchor="middle" fontFamily="DejaVu Sans Mono, monospace" fontWeight={700} fontSize={px(0.38)} fill="#ff3a2a" opacity={0.85 + 0.15 * Math.sin(t * 30)}>{String(n)}</text>
        </g>
      )}
      <rect width={W} height={HH} fill="#05070a" opacity={dark} />
      <rect width={W} height={HH} fill="url(#vig)" opacity={0.6} />
      {c.roll > 3 && <rect width={W} height={HH} fill="#fff" opacity={0.05} />}
    </svg>
  );
};

export const ColumnP2Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P2_FPS;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) contrast(1.04)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig2 t={t} />
            <hemisphereLight args={["#9fb0b0", "#2a2f30", 0.6]} />
            <Cell t={t + 100} conc={conc} toon />
            <World t={t} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Overlay t={t} />
    </AbsoluteFill>
  );
};

