// The Column · Phần 3 "KHAY XUỐNG" (H3.01–H3.10, 23 s) — phong cách A. Sơ đồ: locations/column/plan.json (khay 1,5 × 1,5 m lấp giữa lỗ ±1,15 m).
// Khay thép lao xuống, phanh rầm, trên khay: đĩa vỡ, xương gà, bánh mì, một quả táo. ABEL gặm xương, TÔI chộp táo, ABEL nắm cổ tay ("Mine."),
// giằng co, táo rơi lăn tới mép khay, TÔI lao tới bắt, lén nhét mẩu bánh mì vào túi. Đồng hồ về 0, khay tụt xuống, tường đỏ lên (ABEL: "What did you keep?!"),
// TÔI móc bánh ném xuống lỗ, tường nguội. Toạ độ như Cell.tsx (x Đông, y lên, z Nam; yaw 0 nhìn −z). Vật rắn đặc, panel DoubleSide.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, Blob, F, HH, HIPJ, Part, SKIN_ME, ToonHand, ToonMan, W, kf, omat, sec, tmat, useConc, bmatX, type Pose } from "./Toon";
import { G } from "../../character/materials";
import { Defs, NS } from "../../stile2/Neu";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);
const mixP = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export const P3_FPS = 30;
// scripts/column_p3_assets.py đọc khối này bằng regex (JSON)
export const CTL3 = {
  "dur": 23.0,
  "trayA": 0.25, "bang": 1.42,
  "walkA": 2.2, "walkB": 3.4,
  "reachA": 3.7, "gripA": 4.7, "line1": 5.95, "grabA": 5.8, "releaseA": 9.0,
  "rollA": 9.3, "edgeA": 11.0, "catchA": 11.25,
  "breadA": 12.9, "pocketA": 14.0, "clockZero": 15.4,
  "leaveA": 14.6, "leaveB": 15.6, "dropA": 16.0,
  "heatA": 17.6, "line2": 18.2, "backA": 18.0, "backB": 18.9,
  "throwA": 20.6, "throwB": 21.4, "coolA": 22.2
};
const C = CTL3;
export const COLP3_DURATION_S = C.dur;

// ---------------------------------------------------------------- khay & đồ ăn
const TRAY_H = 0.75; // nửa cạnh khay
const TRAY_UP = 0.05; // mặt khay khi dừng
const trayY = (t: number) => {
  if (t < C.trayA) return 9;
  if (t < C.bang) return 9 - 6.5 * (t - C.trayA) ** 2 + 0 - (9 - 6.5 * (C.bang - C.trayA) ** 2 - TRAY_UP) * 0;
  if (t < C.dropA - 0.4) { const u = t - C.bang; return TRAY_UP + 0.2 * Math.exp(-u * 5) * Math.abs(Math.sin(u * 15)); }
  if (t < C.dropA) return TRAY_UP + 0.03 * Math.sin((t - (C.dropA - 0.4)) * 40) * (t - (C.dropA - 0.4)) / 0.4;
  return TRAY_UP - 6.5 * (t - C.dropA) ** 2;
};
const trayYc = (t: number) => Math.max(TRAY_UP, trayY(t) < 8.9 ? trayY(t) : 9) * 1;
const clockAt = (t: number) => Math.max(0, Math.round(kf(t, [[0, 90], [2.0, 90], [3.0, 88], [8.8, 70], [10.4, 70], [15.0, 3], [15.5, 0], [30, 0]])[0]));

// vị trí tương đối trên khay
const BONE: V3 = [0.5, 0, 0.1];
const APPLE0: V3 = [0.1, 0, 0.0];
const BREAD: V3 = [-0.15, 0, 0.2];

// ---------------------------------------------------------------- ABEL (đi bộ + IK tay phải)
const ABEL_SC = 0.92;
const REST: V3 = [1.2, 0, 1.45];
const ONTRAY: V3 = [0.62, 0, 0.18];
const FACE: V3 = [0.95, 0, 1.55];
const abelPath = (t: number) => {
  // [x,z,ground,walking,heading]
  const w1 = smooth(t, C.walkA, C.walkB), w2 = smooth(t, C.leaveA, C.leaveB), w3 = smooth(t, C.backA, C.backB);
  const mid1: V3 = [1.0, 0, 0.95], mid2: V3 = [1.0, 0, 0.95];
  const seg = (a: V3, m: V3, b: V3, u: number): V3 => u < 0.5 ? mixP(a, m, u * 2) : mixP(m, b, (u - 0.5) * 2);
  let p = seg(REST, mid1, ONTRAY, w1);
  p = t >= C.leaveA - 0.01 ? seg(ONTRAY, mid2, REST, w2) : p;
  if (t >= C.backA - 0.01) p = mixP(REST, FACE, w3);
  const onTray = (t > C.walkA + 0.6 && t < C.leaveB - 0.4) ? 1 : 0;
  const ground = lerp(0, TRAY_UP, smooth(t, C.walkA + 0.5, C.walkB) - smooth(t, C.leaveA + 0.3, C.leaveA + 0.9));
  void onTray;
  const walking = (t > C.walkA && t < C.walkB + 0.15) || (t > C.leaveA && t < C.leaveB + 0.15) || (t > C.backA && t < C.backB + 0.15);
  const t0 = t < 8 ? C.walkA : t < 17 ? C.leaveA : C.backA;
  return { p, ground, walking, ph: (t - t0) * 6.3 };
};
const abelState = (t: number) => {
  const a = abelPath(t);
  const hip: V3 = [a.p[0], 0.8 + a.ground - 0.02 * (a.walking ? Math.abs(Math.sin(a.ph * 0.5)) : 0), a.p[2]];
  const cam = camPos(t);
  const faceC = Math.atan2(0.1 - hip[0], 0.05 - hip[2]); // nhìn vào khay
  const toMe = Math.atan2(cam[0] - hip[0], cam[2] - hip[2]);
  const dPrev = abelPath(t - 0.05).p, dNow = a.p;
  const hd = Math.atan2(dNow[0] - dPrev[0], dNow[2] - dPrev[2]);
  let ry = Math.PI; // đứng ở mép, nhìn −z (khớp cuối P2)
  const onT = smooth(t, C.walkB - 0.6, C.walkB) * (1 - smooth(t, C.leaveA - 0.4, C.leaveA));
  ry = a.walking && Math.hypot(dNow[0] - dPrev[0], dNow[2] - dPrev[2]) > 1e-4 ? hd : lerpA(ry, faceC, onT);
  if (!a.walking && t > C.leaveB) ry = lerpA(Math.PI, toMe, smooth(t, C.line2 - 0.4, C.line2));
  if (!a.walking && t > C.backB) ry = toMe;
  return { hip, ry, walking: a.walking, ph: a.ph };
};
function lerpA(a: number, b: number, k: number) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; }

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

// ---------------------------------------------------------------- tay TÔI & táo (thế giới)
const appleRest = (): V3 => [APPLE0[0], TRAY_UP + 0.045, APPLE0[2]];
const jit = (t: number, k: number): V3 => [Math.sin(t * 13) * 0.04 * k, Math.sin(t * 17) * 0.03 * k, Math.cos(t * 11) * 0.04 * k];
const rHandW = (t: number): V3 => {
  const r = appleRest();
  if (t < C.gripA) return mixP([r[0] - 0.05, r[1] + 0.3, r[2] + 0.2], [r[0], r[1] + 0.03, r[2] + 0.0], smooth(t, C.reachA, C.gripA));
  if (t < C.releaseA) {
    const lift = smooth(t, C.gripA, C.gripA + 0.6);
    const j = jit(t, smooth(t, C.grabA + 0.3, C.grabA + 0.8) * (1 - smooth(t, C.releaseA - 0.3, C.releaseA)));
    return [r[0] + j[0], r[1] + 0.03 + 0.22 * lift + j[1], r[2] + 0.05 * lift + j[2]];
  }
  // sau khi buông: tay giật lùi rồi lao theo táo
  const ap = appleAt(t);
  const chase = smooth(t, C.edgeA - 0.5, C.catchA);
  const base: V3 = [0.12, 0.55, 0.45];
  return mixP(base, [ap[0], ap[1] + 0.03, ap[2] - 0.02], chase);
};
const appleAt = (t: number): V3 => {
  const r = appleRest();
  if (t < C.gripA) return r;
  if (t < C.releaseA) { const h = rHandW(t); return [h[0], h[1] - 0.03 + 0.035, h[2]]; }
  const h0 = rHandW(C.releaseA - 0.001);
  const fall = smooth(t, C.releaseA, C.rollA + 0.1);
  if (t < C.edgeA) {
    const u = smooth(t, C.rollA, C.edgeA);
    const y0 = lerp(h0[1] + 0.005, r[1], fall);
    return [lerp(h0[0], 0.12, u), y0, lerp(h0[2], TRAY_H + 0.02, u)];
  }
  // rơi qua mép khay, TÔI bắt ở y ≈ −0,2
  const tau = t - C.edgeA;
  if (t < C.catchA) return [0.12, r[1] - 4 * tau * tau, TRAY_H + 0.02 + 0.1 * tau];
  const hold = smooth(t, C.catchA, C.catchA + 1.0);
  const c: V3 = [0.12, r[1] - 4 * (C.catchA - C.edgeA) ** 2, TRAY_H + 0.05];
  return mixP(c, [0.1, 0.35, 0.62], hold);
};
const breadW = (t: number): V3 => [BREAD[0], TRAY_UP + 0.035, BREAD[2]];

// ---------------------------------------------------------------- máy quay
const KNEEL: V3 = [0.0, 0.85, 1.95];
const ONT: V3 = [0.05, 0.7, 0.3];
const LUNGE: V3 = [0.12, 0.38, 0.5];
const BACK: V3 = [0.05, 0.9, 1.6];
function camPos(t: number): V3 {
  let p = mixP(KNEEL, ONT, smooth(t, 2.4, 3.4));
  p = mixP(p, LUNGE, smooth(t, 10.4, 11.0));
  p = mixP(p, ONT, smooth(t, 12.4, 13.0));
  p = mixP(p, BACK, smooth(t, C.leaveA - 0.2, C.leaveB));
  return p;
}
const abelHeadP = (t: number): V3 => { const s = abelState(t); return [s.hip[0], s.hip[1] + 0.74 * ABEL_SC, s.hip[2]]; };
const trayUp = (t: number): V3 => [0, Math.min(Math.max(trayY(t), -6) + 0.3, 6), 0];
const camTarget = (t: number): V3 => {
  const hole0: V3 = [1.2, -2.0, 0.2];
  const food: V3 = [0.15, 0.12, 0.05];
  const clock: V3 = [-1.6, 2.2, -3.36];
  const bread: V3 = [BREAD[0], 0.1, BREAD[2]];
  const keys: [number, V3][] = [
    [0.0, hole0], [0.25, hole0], [0.6, trayUp(t)], [1.9, trayUp(t)], [2.4, food], [2.8, clock], [3.9, clock], [4.3, food],
    [5.4, food], [5.8, abelHeadP(t)], [7.2, abelHeadP(t)], [7.9, appleAt(t)], [9.1, appleAt(t)], [9.5, clock], [10.1, clock], [10.6, appleAt(t)], [12.6, appleAt(t)], [13.1, bread], [14.1, bread],
    [14.5, food], [14.9, clock], [15.9, clock], [16.3, [0, 0.2, 0.2]], [16.5, [0, Math.max(trayY(t), -6), 0]], [17.4, [0, Math.max(trayY(t), -6), 0]],
    [18.0, abelHeadP(t)], [20.3, abelHeadP(t)], [20.9, [0.0, -2.5, 0.5]], [22.2, [0.0, -2.5, 0.5]], [22.8, [3.3, 1.6, 0.4]], [23, [3.3, 1.6, 0.4]],
  ];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return mixP(a[1], b[1], smooth(t, a[0], b[0]));
};
const camShake = (t: number) => {
  const bang = Math.exp(-Math.max(0, t - C.bang) * 4) * (t > C.bang ? 1 : 0) * 0.03;
  const tug = smooth(t, 6.3, 6.6) * (1 - smooth(t, 8.9, 9.2)) * 0.012;
  const fall = smooth(t, C.dropA - 0.4, C.dropA) * (1 - smooth(t, 17.2, 17.8)) * 0.012;
  const heat = smooth(t, C.heatA, C.heatA + 0.8) * (1 - smooth(t, C.coolA, C.coolA + 0.8)) * 0.004;
  return bang + tug + fall + heat;
};
export const camAt3 = (t: number) => {
  const pos = camPos(t), tg = camTarget(t), sh = camShake(t);
  const p: V3 = [pos[0] + Math.sin(t * 47) * sh, pos[1] + Math.sin(t * 1.5) * 0.004 + Math.sin(t * 61 + 1) * sh * 1.2, pos[2]];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const fl = Math.exp(-(((t - 0.35) / 0.12) ** 2));
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 0.9) * 0.3 + 5 * fl;
  const pitch = (Math.asin(f.y) * 180) / Math.PI + Math.sin(t * 1.1 + 1) * 0.4 + 5 * fl;
  const roll = Math.sin(t * 39) * 60 * sh + (t > C.edgeA - 0.3 && t < C.catchA + 0.8 ? Math.sin((t - (C.edgeA - 0.3)) * Math.PI / 2.0) * 5 : 0) + (t > C.grabA && t < C.grabA + 0.5 ? Math.sin((t - C.grabA) * Math.PI / 0.5) * 4 : 0);
  return { pos: p, yaw, pitch, roll };
};
const camM3 = (t: number) => {
  const c = camAt3(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig3: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt3(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- vật thể
const Tray: React.FC<{ t: number }> = ({ t }) => {
  const y = trayY(t);
  const links: React.ReactNode[] = [];
  const tor = useMemo(() => G.torus(0.04, 0.012, Math.PI * 2), []);
  if (y < -12) return null;
  [[TRAY_H - 0.05, TRAY_H - 0.05], [-(TRAY_H - 0.05), TRAY_H - 0.05], [TRAY_H - 0.05, -(TRAY_H - 0.05)], [-(TRAY_H - 0.05), -(TRAY_H - 0.05)]].forEach(([cx, cz], ci) => {
    for (let i = 0; i < 32; i++) {
      const ly = y + 0.1 + i * 0.12;
      if (ly > 8) continue;
      links.push(<group key={`${ci}-${i}`} position={[cx, ly, cz]} rotation={[0, (i % 2) * Math.PI / 2, 0]}><mesh geometry={tor} material={tmat("#4d5356")} /><mesh geometry={tor} material={omat(0.008)} /></group>);
    }
  });
  const ap = appleAt(t);
  const spin = (t - C.rollA) * 9;
  const rolled = t > C.releaseA;
  return (
    <>
      <group position={[0, y - 0.04, 0]}>
        <Part g={G.box(TRAY_H * 2, 0.08, TRAY_H * 2)} c="#7c868b" ow={0.014} />
        <Part g={G.box(TRAY_H * 2 + 0.04, 0.03, 0.05)} c="#59636a" p={[0, 0.04, TRAY_H]} ow={0.01} />
        <Part g={G.box(TRAY_H * 2 + 0.04, 0.03, 0.05)} c="#59636a" p={[0, 0.04, -TRAY_H]} ow={0.01} />
      </group>
      {links}
      <group position={[0, y, 0]}>
        {/* đĩa vỡ */}
        <Part g={G.cylT(0.14, 0.1, 0.025)} c="#9aa3a6" p={[-0.4, 0.013, -0.35]} r={[0.0, 0.3, 0.1]} ow={0.007} />
        <Part g={G.cylT(0.1, 0.07, 0.022)} c="#8e979a" p={[-0.2, 0.012, -0.48]} r={[0.1, 1.1, 0.25]} ow={0.007} />
        <Part g={G.box(0.09, 0.012, 0.06)} c="#a6aeb0" p={[-0.55, 0.008, -0.2]} r={[0, 0.7, 0]} ow={0.005} />
        {/* xương gà (nằm trên khay tới khi ABEL nhặt) */}
        {(t < 4.0 || t > 5.9) && <Part g={G.capsule(0.012, 0.16)} c="#eae4d2" p={[BONE[0] + (t > 5.9 ? 0.05 : 0), 0.02, BONE[2] + (t > 5.9 ? 0.15 : 0)]} r={[0, 0.5, Math.PI / 2]} ow={0.005} />}
        {/* bánh mì */}
        {!(t > 13.3 && t < 100) && <>
          <Part g={G.box(0.22, 0.07, 0.11)} c="#b9824a" p={[BREAD[0], 0.035, BREAD[2]]} r={[0, 0.3, 0]} ow={0.008} />
          <Part g={G.box(0.12, 0.05, 0.1)} c="#c9935a" p={[BREAD[0] + 0.14, 0.025, BREAD[2] + 0.02]} r={[0, 0.5, 0]} ow={0.007} />
        </>}
      </group>
      {t < C.catchA + 3 && <group position={ap} rotation={[rolled ? spin : 0, 0, 0]}>
        <Blob c="#c8362c" s={[0.045, 0.043, 0.045]} ow={0.006} />
        <Part g={G.capsule(0.004, 0.025)} c="#4a3a24" p={[0, 0.048, 0]} ow={0.003} />
      </group>}
    </>
  );
};
const Bone: React.FC<{ pos: V3 }> = ({ pos }) => (
  <group position={pos} rotation={[0.4, 0.6, 1.3]}>
    <Part g={G.capsule(0.012, 0.15)} c="#eae4d2" ow={0.005} />
    <Blob c="#eae4d2" p={[0, 0.095, 0.0]} s={[0.02, 0.016, 0.016]} ow={0.004} />
    <Blob c="#eae4d2" p={[0, -0.095, 0.0]} s={[0.02, 0.016, 0.016]} ow={0.004} />
  </group>
);
const Dust: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const a = smooth(t, C.bang, C.bang + 0.1) * (1 - smooth(t, C.bang + 1.2, C.bang + 2.2));
  if (a < 0.02) return null;
  const ps: React.ReactNode[] = [];
  for (let i = 0; i < 30; i++) {
    const r1 = Math.abs(Math.sin(i * 5.17) * 977.1) % 1, r2 = Math.abs(Math.sin(i * 9.31) * 631.3) % 1, r3 = Math.abs(Math.sin(i * 3.77) * 411.9) % 1;
    const y = cam[1] + 0.9 - (((t - C.bang) * 0.6 + r3 * 1.4) % 1.4);
    ps.push(<mesh key={i} position={[cam[0] + (r1 - 0.5) * 1.6, y, cam[2] + (r2 - 0.9) * 1.4]} material={bmatX("#c9c4b4", 1)}><boxGeometry args={[0.012, 0.012, 0.012]} /></mesh>);
  }
  return <>{ps}</>;
};
const ME_LOOK = { skin: SKIN_ME, hair: "#2a1f1a", hairStyle: "bald" as const, stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2a2420", iris: "#4a3a2a", eye: 1, brow: 1 };

const World: React.FC<{ t: number }> = ({ t }) => {
  const { c: cam, q, m } = camM3(t);
  const inv = useMemo(() => m.clone().invert(), [t]); // eslint-disable-line react-hooks/exhaustive-deps
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);
  const st = abelState(t);
  // ----- ABEL
  const wk = st.walking ? Math.sin(st.ph) : 0, wc = st.walking ? Math.cos(st.ph) : 0;
  const leg = (s: 1 | -1) => st.walking ? [-s * 0.55 * wk, 0, 0.7 * Math.max(0, s * wc), 0] : [0, 0, 0, 0];
  const lR = leg(1), lL = leg(-1);
  const chew = t > 4.2 && t < 5.7 ? 0.35 + 0.65 * Math.abs(Math.sin(t * 11)) : 0;
  const spk = t > C.line1 + 0.1 && t < C.line1 + 1.1 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 15)) : (t > C.line2 + 0.15 && t < C.line2 + 1.7 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 15)) : 0);
  const bonePick = smooth(t, 3.5, 4.0), eat = smooth(t, 4.0, 4.5) * (1 - smooth(t, 5.6, 5.9));
  const boneW: V3 = [BONE[0], TRAY_UP + 0.02, BONE[2]];
  const bendLean = 0.1 + 0.35 * smooth(t, 3.4, 3.9) * (1 - smooth(t, 4.4, 4.8));
  const grabW = smooth(t, C.grabA - 0.15, C.grabA) * (1 - smooth(t, C.releaseA, C.releaseA + 0.3));
  const rW = rHandW(t);
  const lean = bendLean + 0.12 * grabW;
  const tgt = (grabW > 0.01 ? v3(rW) : v3(boneW));
  const ik = ikArm(tgt, st.hip, st.ry, lean, 0);
  const aRidle: V3 = [-0.3 + Math.sin(t * 2.2) * 0.04, -0.12, -0.5];
  const aRmouth: V3 = [-2.0, -0.35, -2.0];
  let aR = aRidle.map((v, i) => lerp(v, ik[i], Math.max(bonePick * (1 - smooth(t, 4.0, 4.5)), grabW))) as V3;
  aR = aR.map((v, i) => lerp(v, aRmouth[i], eat)) as V3;
  const holdBone = t > 3.8 && t < 5.9;
  const boneHand = fkHand(st.hip, st.ry, lean, 0, aR);
  const bonePos: V3 = holdBone ? [boneHand.x, boneHand.y + 0.02, boneHand.z] : boneW;
  const abel: Partial<Pose> = {
    lean, twist: Math.sin(t * 0.7) * 0.05,
    hx: 0.15 + 0.3 * smooth(t, C.heatA, C.heatA + 0.6) * 0 + (spk > 0 ? Math.sin(t * 6) * 0.06 : 0), hy: Math.sin(t * 0.8) * 0.1, hz: Math.sin(t * 0.6) * 0.05,
    aR, aL: [st.walking ? 0.55 * wk : -0.35 + (spk > 0 ? Math.sin(t * 5) * 0.25 : 0), 0.12, st.walking ? -0.3 : -0.8],
    lR, lL, mouth: Math.max(chew, spk), blink: (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [Math.sin(t * 1.3) * 0.4, -0.3 * (1 - eat)],
    brows: spk > 0 ? 0.7 : t > C.line2 - 0.5 ? 0.9 : 0.15, knife: 0,
  };
  // ----- tay TÔI: toạ độ camera ↔ thế giới
  const brea = Math.sin(t * 1.5) * 4;
  const wR = smooth(t, C.reachA - 0.2, C.reachA + 0.4) * (1 - smooth(t, 12.6, 13.2));
  const rKey = kf(t, [[0, 1440, 1400], [30, 1440, 1400]]);
  const dep = 0.46;
  const rvCam = scr(rKey[0], rKey[1] + brea * 0.4, dep);
  const rvW = v3(rW).applyMatrix4(inv);
  const rv = rvCam.lerp(rvW, wR);
  const wL = smooth(t, C.breadA - 0.1, C.breadA + 0.4) * (1 - smooth(t, C.pocketA, C.pocketA + 0.6));
  const lk = kf(t, [[0, 420, 1400], [C.pocketA, 420, 1400], [C.pocketA + 0.6, 380, 1400], [C.throwA - 0.4, 380, 1400], [C.throwA, 520, 1050], [C.throwB - 0.2, 900, 560], [C.throwB + 0.5, 1100, 700], [C.throwB + 1.2, 420, 1400], [30, 420, 1400]]);
  const lvCam = scr(lk[0], lk[1] + brea * 0.5, dep);
  const bw: V3 = [BREAD[0] + 0.03, TRAY_UP + 0.08, BREAD[2]];
  const lv = lvCam.lerp(v3(bw).applyMatrix4(inv), wL);
  const mk = (v: THREE.Vector3, ang: number) => ({ pos: toW(v), q: q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -deg(ang), "ZXY"))) });
  const Rh = mk(rv, -20), Lh = mk(lv, 14);
  const breadInHand = (t > C.breadA + 0.5 && t < C.pocketA + 0.9) || (t > C.throwA && t < C.throwB);
  // bánh ném xuống lỗ
  const bt = t - C.throwB;
  const breadFlight = t >= C.throwB && t < C.throwB + 1.6;
  const bp0 = Lh.pos.clone();
  const breadFly: V3 = [0.06 + -0.05 * bt, 1.0 + 0.4 * bt - 4.9 * bt * bt, 1.1 - 0.9 * bt];
  void bp0;
  const showLegs = t < 2.6;
  const fy = deg(cam.yaw) + Math.PI;
  const fwdv = new THREE.Vector3(-Math.sin(deg(cam.yaw)), 0, -Math.cos(deg(cam.yaw)));
  const mePose: Partial<Pose> = { lean: 0.05, lR: [-1.25, -0.07, 0.6], lL: [-1.2, 0.07, 0.75] };
  return <>
    {showLegs && <ToonMan look={ME_LOOK} pose={mePose} hip={[cam.pos[0] - fwdv.x * 0.12, 0.13, cam.pos[2] - fwdv.z * 0.12]} ry={fy} body />}
    <ToonMan look={ABEL} pose={abel} hip={st.hip} ry={st.ry} />
    <Tray t={t} />
    {t > 3.8 && t < 20 && <Bone pos={bonePos} />}
    <Dust t={t} cam={cam.pos} />
    <ToonHand pos={Lh.pos} q={Lh.q} curl={breadInHand ? 0.9 : 0.5} side={-1} />
    <ToonHand pos={Rh.pos} q={Rh.q} curl={t > C.gripA && t < 12.6 ? 0.95 : 0.6} side={1} />
    {breadInHand && <group position={Lh.pos.clone().add(new THREE.Vector3(0, 0, 0))}><Part g={G.box(0.11, 0.05, 0.08)} c="#c9935a" p={[0, -0.02, 0]} ow={0.006} /></group>}
    {breadFlight && <group position={breadFly} rotation={[bt * 6, bt * 4, 0]}><Part g={G.box(0.11, 0.05, 0.08)} c="#c9935a" ow={0.006} /></group>}
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D
const heatK = (t: number) => smooth(t, C.heatA, C.heatA + 1.0) * (1 - smooth(t, C.coolA, C.coolA + 0.7));
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m } = camM3(t);
  const inv = m.clone().invert();
  const pr = (q: V3) => { const v = v3(q).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (F * v.x) / d, y: HH / 2 - (F * v.y) / d, d }; };
  const cp = pr([-1.6, 2.2, -3.36]);
  const n = clockAt(t);
  const px = (w: number) => (F * w) / Math.max(0.5, cp.d);
  const h = heatK(t);
  const glow = h * (0.8 + 0.2 * Math.sin(t * 6));
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Defs s={NS.gouache} />
      {cp.d > 0 && t > 1.8 && (
        <g transform={`translate(${cp.x},${cp.y})`}>
          <rect x={-px(0.5)} y={-px(0.22)} width={px(1.0)} height={px(0.44)} rx={px(0.03)} fill="#0b0c0d" stroke="#2d2622" strokeWidth={px(0.03)} />
          <text x={0} y={px(0.13)} textAnchor="middle" fontFamily="DejaVu Sans Mono, monospace" fontWeight={700} fontSize={px(0.38)} fill="#ff3a2a" opacity={n === 0 ? 0.5 + 0.5 * Math.sin(t * 18) : 0.9}>{String(n)}</text>
        </g>
      )}
      {t > 1.9 && t < 22.8 && (
        <g transform={`translate(${W / 2},120)`} opacity={0.85}>
          <rect x={-90} y={-42} width={180} height={84} rx={8} fill="#0b0c0d" stroke="#2d2622" strokeWidth={4} />
          <text x={0} y={22} textAnchor="middle" fontFamily="DejaVu Sans Mono, monospace" fontWeight={700} fontSize={64} fill="#ff3a2a" opacity={n === 0 ? 0.5 + 0.5 * Math.sin(t * 18) : 1}>{String(n)}</text>
        </g>
      )}
      <rect width={W} height={HH} fill="#05070a" opacity={0.3} />
      {h > 0.01 && <rect width={W} height={HH} fill="#ff2a14" opacity={0.34 * glow} style={{ mixBlendMode: "screen" }} />}
      {h > 0.01 && <rect width={W} height={HH} fill="url(#vig)" opacity={0.3} />}
      <rect width={W} height={HH} fill="url(#vig)" opacity={0.6} />
    </svg>
  );
};

export const ColumnP3Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P3_FPS;
  const h = heatK(t);
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="heatf" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency={`0.006 ${0.03 + 0.01 * Math.sin(t * 3)}`} numOctaves={2} seed={Math.floor(t * 12) % 7} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={h * 16} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <AbsoluteFill style={{ filter: h > 0.02 ? "url(#heatf) saturate(1.05) contrast(1.04)" : "saturate(1.05) contrast(1.04)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig3 t={t} />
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
export { ABEL as _ABEL };
