// The Column · Phần 6 "HAI MẢNH GIẤY" (H6.01–H6.10, 23 s) — phong cách A. Nối tiếp Phần 5: Abel treo nửa người trên mép lỗ (cạnh Đông x=1,15, z≈1),
// TÔI chộp cổ tay, dao rơi, kéo lên, ngã ra sàn; Abel xoè nắm tay: mảnh giấy giống hệt; so hai mảnh dưới đèn pin; tiếng cười từ tầng trên; mảnh thứ ba: "GOODNIGHT, 48.";
// đèn đỏ nhấp nháy dồn dập. Toạ độ như Cell.tsx (x Đông, y lên, z Nam; yaw 0 nhìn −z).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, F, HH, HIPJ, Part, SKIN_ME, ToonHand, ToonMan, W, kf, sec, talk, useConc } from "./Toon";
import { FlashHand } from "./Part2";
import { G } from "../../character/materials";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);
const mixP = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export const P6_FPS = 30;
// scripts/column_p6_assets.py đọc khối này bằng regex (JSON)
export const CTL6 = {
  "dur": 23.0,
  "grabA": 0.9, "knifeA": 2.0, "line1": 4.0, "pullA": 3.6, "pullB": 7.2, "sitA": 7.8, "line2": 8.2, "showA": 9.0,
  "compareA": 11.0, "zoomA": 13.0, "giggle": 15.0, "peekA": 15.2, "peekB": 17.8, "paperA": 17.0, "landA": 19.4, "textA": 20.0, "redA": 20.5
};
const C = CTL6;
export const COLP6_DURATION_S = C.dur;
const ABEL_SC = 0.92;

// ---------------------------------------------------------------- ABEL
const abelHip0 = (t: number): V3 => {
  const k = kf(t, [[0, 1.08, 0.55, 1.0], [0.8, 1.0, 0.18, 1.0], [C.pullA, 1.0, 0.18, 1.0], [C.pullA + 1.5, 1.35, 0.3, 1.0], [C.pullB, 1.8, 0.24, 1.55], [C.sitA, 1.85, 0.2, 1.7], [C.sitA + 1.0, 1.85, 0.15, 1.75], [30, 1.85, 0.15, 1.75]]);
  return [k[0], k[1], k[2]];
};
const shaftK = (t: number) => smooth(t, 1.0, 1.3) * (1 - smooth(t, 5.2, 6.2));
const abelHip = (t: number): V3 => {
  const h0 = abelHip0(t), k = shaftK(t);
  if (k < 0.001) return h0;
  const cp = camPos(t);
  return mixP(h0, [cp[0] - 0.1, cp[1] - 1.1, cp[2] - 0.6], k);
};
const wristT = (t: number): V3 => {
  const h = abelHip(t);
  const hang = 1 - smooth(t, C.pullA, C.pullB);
  return [h[0] + lerp(0.22, 0.5, 1 - hang), h[1] - 0.08 + 0.3 * (1 - hang), h[2]];
};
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
const abelLean = (t: number) => abelLean0(t) * (1 - shaftK(t));
const abelLean0 = (t: number) => {
  const hang = 1 - smooth(t, C.pullA, C.pullB);
  const lie = smooth(t, C.pullB - 0.4, C.pullB) * (1 - smooth(t, C.sitA, C.sitA + 0.9));
  return lerp(0.1, -1.15, smooth(t, 0, 0.6)) * hang + (1 - hang) * (-1.3 * lie + 0.15 * (1 - lie)) + Math.sin(t * 5) * 0.03 * lie;
};

// ---------------------------------------------------------------- máy quay
function camPos(t: number): V3 {
  const k = kf(t, [
    [0, 3.1, 0.55, 1.1], [0.9, 1.85, 0.36, 1.0], [1.25, 1.25, 0.42, 0.9], [1.55, 0.8, 0.3, 0.7], [1.95, 0.5, -1.2, 0.5], [2.6, 0.4, -4.4, 0.4], [3.6, 0.4, -4.9, 0.4], [4.6, 0.5, -2.8, 0.5], [5.3, 0.65, -0.3, 0.6], [5.65, 0.85, 0.34, 0.7], [6.1, 1.3, 0.42, 0.9], [6.6, 1.8, 0.4, 1.0], [C.pullB, 2.5, 0.3, 1.2], [C.sitA, 2.55, 0.5, 1.2],
    [C.peekA, 2.55, 0.55, 1.2], [C.peekA + 0.7, 2.5, 0.7, 1.3], [C.peekB, 2.4, 0.7, 1.3], [C.peekB + 0.8, 2.5, 0.55, 1.2], [30, 2.5, 0.55, 1.2],
  ].map(([a, x, y, z]) => [a, x, y, z]));
  // chống xuyên: trong lòng hố (y < 0,25) giữ camera cách thành ≥ 0,2 m (hố nửa cạnh 1,15)
  if (k[1] < 0.25) return [Math.max(-0.95, Math.min(0.95, k[0])), k[1], Math.max(-0.95, Math.min(0.95, k[2]))];
  return [k[0], k[1], k[2]];
}
const abelHeadP = (t: number): V3 => { const h = abelHip(t); const l = abelLean(t); return [h[0] + Math.sin(l) * 0.7 * ABEL_SC * -1, h[1] + Math.cos(l) * 0.74 * ABEL_SC, h[2]]; };
const paper3 = (t: number): { p: V3; r: V3 } => {
  if (t < C.paperA) return { p: [0.45, 3.2, -1.2], r: [0, 0, 0] };
  const u = Math.min(1, (t - C.paperA) / (C.landA - C.paperA));
  const e = u * (0.5 + 0.5 * u);
  return { p: [lerp(0.45, 2.05, e) + 0.25 * Math.sin(u * 9) * (1 - u), lerp(3.1, 0.012, e), lerp(-1.2, 1.1, e) + 0.18 * Math.cos(u * 7) * (1 - u)], r: [0.8 * Math.sin(u * 11), u * 10, 0.6 * Math.cos(u * 8) * (1 - u)] };
};
const knifeAt = (t: number): V3 => {
  const h = fkHand(abelHip(t), Math.atan2(camPos(t)[0] - abelHip(t)[0], camPos(t)[2] - abelHip(t)[2]), abelLean(t), 0, [-1.1, -0.2, -0.9]);
  const tt = Math.max(0, t - C.knifeA);
  return [h.x - 0.1 * tt, h.y - 4.9 * tt * tt, h.z];
};
const shaftT = (t: number): V3 => { const c = camPos(t); return [c[0] - 0.1, c[1] - 1.5, c[2] - 0.7]; };
const camTarget = (t: number): V3 => {
  const hd = abelHeadP(t);
  const keys: [number, V3][] = [
    [0, [1.0, 0.45, 1.0]], [0.9, [1.0, 0.25, 1.0]], [1.3, shaftT(t)], [5.4, shaftT(t)], [6.4, [1.5, 0.3, 1.2]], [C.pullB - 0.3, [1.6, 0.3, 1.3]],
    [C.pullB + 0.2, [1.9, 2.8, 1.3]], [C.sitA, hd], [C.compareA - 0.3, hd], [C.compareA + 0.3, [1.9, 0.15, 1.3]], [C.peekA - 0.3, [1.9, 0.15, 1.3]], [C.peekA + 0.6, [-0.1, 3.1, -1.2]],
    [C.peekB, [-0.1, 3.1, -1.2]], [C.peekB + 0.5, paper3(t).p], [C.landA, paper3(t).p], [C.landA + 0.6, [2.1, 0.05, 1.2]], [30, [2.05, 0.1, 1.15]],
  ];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return mixP(a[1], b[1], smooth(t, a[0], b[0]));
};
const camShake = (t: number) => {
  const grab = Math.exp(-Math.max(0, t - C.grabA) * 5) * (t > C.grabA ? 1 : 0) * 0.025;
  const pull = smooth(t, C.pullA - 0.2, C.pullA + 0.3) * (1 - smooth(t, C.pullB, C.pullB + 0.4)) * 0.014;
  const fall = Math.exp(-Math.max(0, t - C.pullB) * 4) * (t > C.pullB ? 1 : 0) * 0.03;
  const breath = smooth(t, C.pullB + 0.3, C.pullB + 1) * (1 - smooth(t, 11.0, 12.5)) * 0.003;
  return grab + pull + fall + breath;
};
export const camAt6 = (t: number) => {
  const pos = camPos(t), tg = camTarget(t), sh = camShake(t);
  const p: V3 = [pos[0] + Math.sin(t * 47) * sh, pos[1] + Math.sin(t * 1.4) * 0.006 + Math.sin(t * 61 + 1) * sh * 1.2, pos[2]];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 0.9) * 0.3;
  const pitch = (Math.asin(f.y) * 180) / Math.PI + Math.sin(t * 1.1 + 1) * 0.4;
  const roll = kf(t, [[0, -4], [1.0, 2], [C.pullA, 2], [C.pullB, 18], [C.sitA + 0.3, 6], [C.peekA, 2], [30, 0]])[0] + Math.sin(t * 39) * 60 * sh;
  return { pos: p, yaw, pitch, roll };
};
const camM6 = (t: number) => {
  const c = camAt6(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig6: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt6(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- cảnh 3D
const UP_LOOK = { skin: "#d9a98a", hair: "#3a2c22", hairStyle: "bald" as const, stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2a2420", iris: "#3a4a5a", eye: 1, brow: 1 };
const Paper: React.FC<{ pos: V3 | THREE.Vector3; q?: THREE.Quaternion; rot?: V3 }> = ({ pos, q, rot }) => (
  <group position={pos as any} quaternion={q} rotation={q ? undefined : rot}>
    <Part g={G.box(0.2, 0.004, 0.28)} c="#e9e2c8" ow={0.004} />
  </group>
);
const World: React.FC<{ t: number }> = ({ t }) => {
  const { c: cam, q, m } = camM6(t);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const hip = abelHip(t);
  const ry = Math.atan2(cam.pos[0] - hip[0], cam.pos[2] - hip[2]);
  const lean = abelLean(t);
  const sat = smooth(t, C.sitA, C.sitA + 0.9);
  const spk = (t > C.line1 + 0.1 && t < C.line1 + 3.0) || (t > C.line2 + 0.1 && t < C.line2 + 4.9) ? 0.4 + 0.6 * Math.abs(Math.sin(t * 15)) : 0;
  const grip = smooth(t, C.grabA - 0.3, C.grabA) * (1 - smooth(t, C.pullB + 0.5, C.pullB + 1.0));
  const wr = wristT(t);
  const ik = ikArm(v3(wr), hip, ry, lean, 0);
  const show = smooth(t, C.showA, C.showA + 0.5) * (1 - smooth(t, C.zoomA + 1.5, C.zoomA + 2.2) * 0);
  const aShow: V3 = [-1.0, 0.1, -0.9];
  const aRest: V3 = [-0.35, -0.12, -0.5];
  let aR = aRest.map((v, i) => lerp(v, ik[i], grip)) as V3;
  aR = aR.map((v, i) => lerp(v, aShow[i], show)) as V3;
  const knife = 1 - smooth(t, C.knifeA, C.knifeA + 0.12);
  const kp = knifeAt(t);
  const tremble = Math.sin(t * 38) * 0.03 * smooth(t, C.showA, C.showA + 0.5);
  const sit = sat;
  const abel = {
    lean, twist: 0, hx: 0.2 - 0.2 * sat, hy: Math.sin(t * 0.8) * 0.1, hz: 0,
    aR: [aR[0] + tremble, aR[1], aR[2]] as V3, aL: [-0.3 - 1.2 * (1 - smooth(t, C.pullA, C.pullA + 0.3)) * smooth(t, 0.3, 0.8), 0.3, -0.5] as V3,
    lR: (sit > 0.5 ? [-1.25, -0.07, 0.6, 0] : [0, 0, 0, 0]) as any, lL: (sit > 0.5 ? [-1.2, 0.07, 0.75, 0] : shaftK(t) > 0.5 ? [0.05, 0, 0.05, 0] : [0.3, 0, 0.2, 0]) as any,
    mouth: spk, blink: (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [Math.sin(t * 1.3) * 0.3, -0.3], brows: t < C.pullB ? 1 : 0.5, knife,
  };
  // ----- tay TÔI
  const brea = Math.sin(t * 1.5) * 3;
  const pull = sec(t, C.grabA - 0.2, C.pullB + 0.8);
  const wp = (o: V3): V3 => [wr[0] + o[0], wr[1] + o[1], wr[2] + o[2]];
  const lw = kf(t, [[0, 420, 1400], [C.pullB + 1.0, 420, 1400], [C.compareA - 0.4, 640, 760], [30, 640, 760]]);
  const lvCam = scr(lw[0], lw[1] + brea, 0.42);
  const rvCamOut = scr(1440, 1400, 0.46);
  const mk = (v: THREE.Vector3, ang: number) => ({ pos: toW(v), q: q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -deg(ang), "ZXY"))) });
  const gripPose = (off: V3, ang: number) => ({ pos: v3(wp(off)), q: q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, ang, 0))) });
  const Rg = gripPose([0.03, 0.02, 0.04], 0.3), Lg = gripPose([0.03, 0.02, -0.03], -0.3);
  const Lc = mk(lvCam, 14);
  const lPos = pull > 0.5 ? Lg.pos : Lc.pos, lQ = pull > 0.5 ? Lg.q : Lc.q;
  const flashV = scr(1230, 830, 0.46);
  const flashOn = sec(t, C.compareA - 0.6, 30);
  const flashShow = t > C.pullB + 0.8;
  // giấy
  const paperAbel = scr(1230, 540, 0.42), paperMe = scr(690, 540, 0.42);
  const zoomK = smooth(t, C.zoomA, C.zoomA + 0.6);
  const paperQ = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.06, 0, deg(-4))));
  const pA = toW(paperAbel.clone().lerp(scr(960, 540, 0.42), zoomK));
  const pM = toW(paperMe.clone().lerp(scr(380, 540, 0.42), zoomK));
  const showPapers = t > C.compareA - 0.6 && t < C.compareA + 3.8;
  const p3 = paper3(t);
  const p3Held = t > C.landA + 0.5;
  const p3Pos = toW(scr(960, 540, 0.42));
  const showP3 = t > C.paperA - 0.05;
  // người tầng trên
  const upVis = sec(t, C.peekA + 0.3, C.peekB - 0.1) * smooth(t, C.peekA + 0.3, C.peekA + 0.8) * (1 - smooth(t, C.peekB - 0.5, C.peekB - 0.1));
  const ryy = -0.3, sw = Math.sin(t * 3.2);
  const upper = upVis > 0.02 ? <group position={[0.1 - Math.sin(ryy) * (1 - upVis) * 0.9, 2.95 + HIPJ * 0.92 * 1.6 - (1 - upVis) * 0.5, -1.2 - Math.cos(ryy) * (1 - upVis) * 0.9]} scale={1.6}><ToonMan look={UP_LOOK} hip={[0, 0, 0]} ry={ryy} pose={{
    lean: 0.55 + sw * 0.06, hx: 0.55, hy: sw * 0.25, hz: sw * 0.1, aR: [-1.8, -0.2, -0.4], aL: [-1.3 + sw * 0.4, 0.2, -0.5], mouth: talk(t, C.giggle, C.giggle + 2.7), brows: -0.5, eye: [0, -0.8],
  } as any} /></group> : null;
  void SKIN_ME;
  return <>
    <ToonMan look={ABEL} pose={abel as any} hip={hip} ry={ry} />
    {knife < 0.5 && t < C.knifeA + 1.6 && <group position={kp} rotation={[(t - C.knifeA) * 9, (t - C.knifeA) * 5, 0]}><Part g={G.box(0.03, 0.01, 0.22)} c="#c9d0d4" ow={0.005} /></group>}
    {upper}
    <ToonHand pos={Rg.pos} q={Rg.q} curl={0.95} side={1} />
    {pull > 0.5 || t > C.pullB + 0.8 ? <ToonHand pos={lPos} q={lQ} curl={pull > 0.5 ? 0.95 : 0.6} side={-1} /> : null}
    {flashShow && <FlashHand pos={toW(flashV)} q={q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.15, 0)))} press={0} on={flashOn} />}
    {showPapers && <>
      <Paper pos={pM} q={paperQ} /><Paper pos={pA} q={paperQ} />
    </>}
    {showP3 && !p3Held && <Paper pos={p3.p} rot={p3.r} />}
    {p3Held && <Paper pos={p3Pos} q={paperQ} />}
    <group visible={false}>{rvCamOut ? null : null}</group>
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m } = camM6(t);
  const inv = m.clone().invert();
  const pr = (p: V3) => { const v = v3(p).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (F * v.x) / d, y: HH / 2 - (F * v.y) / d, d }; };
  const px = (w: number) => (F * w) / 0.42;
  const zoomK = smooth(t, C.zoomA, C.zoomA + 0.6);
  const aPos = { x: lerp(1230, 960, zoomK), y: 540 }, mPos = { x: lerp(690, 380, zoomK), y: 540 };
  const showPapers = t > C.compareA - 0.6 && t < C.compareA + 3.8;
  const fa = Math.min(smooth(t, C.compareA - 0.4, C.compareA), 1 - smooth(t, C.compareA + 3.3, C.compareA + 3.8));
  const text = (cx: number, cy: number, lines: string[], op: number, rot = -4, s = 0.034) => (
    <g transform={`translate(${cx},${cy}) rotate(${rot})`} opacity={op}>
      {lines.map((l, i) => <text key={i} x={0} y={px(0.003) + (i - 1) * px(0.075)} textAnchor="middle" fontFamily="DejaVu Sans, sans-serif" fontWeight={700} fontStyle="italic" fontSize={px(s)} fill="#2a1d18" transform={`rotate(${(i - 1) * 1.6})`}>{l}</text>)}
    </g>
  );
  const l3 = smooth(t, C.textA, C.textA + 0.5);
  // đèn đỏ nhấp nháy dồn dập
  const redK = smooth(t, C.redA, C.redA + 0.6);
  const rate = lerp(3, 11, smooth(t, C.redA, C.dur));
  const flick = redK * (Math.sin(t * rate * Math.PI * 2) > 0 ? 1 : 0.25);
  const ab = pr(abelHeadPos(t));
  const beamOn = sec(t, 0, 30);
  void beamOn;
  const dark = 0.4;
  const vy = (camPos(t + 0.05)[1] - camPos(t - 0.05)[1]) / 0.1;
  const sp = Math.min(1, Math.abs(vy) / 4);
  const streaks = sp > 0.05 ? Array.from({ length: 22 }, (_, i) => {
    const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, r2 = Math.abs(Math.sin(i * 78.233) * 12345.6) % 1;
    const y0 = ((r2 * 1400 + t * 1800 * (vy < 0 ? -1 : 1) * (0.6 + r1)) % 1400 + 1400) % 1400 - 160;
    return <rect key={i} x={120 + r1 * 1680} y={y0} width={3} height={120 + 260 * sp} fill="#cfd6d6" opacity={0.28 * sp} />;
  }) : null;
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="vig6" cx="50%" cy="50%" r="75%"><stop offset="45%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="1" /></radialGradient>
        <radialGradient id="fl6" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff2c8" stopOpacity="0.7" /><stop offset="60%" stopColor="#fff2c8" stopOpacity="0.22" /><stop offset="100%" stopColor="#fff2c8" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={W} height={HH} fill="#050202" opacity={dark} />
      <rect width={W} height={HH} fill="#ff2a14" opacity={0.18 + 0.3 * flick} style={{ mixBlendMode: "screen" }} />
      {t < C.compareA - 0.5 && ab.d > 0.2 && <ellipse cx={ab.x} cy={ab.y} rx={520} ry={400} fill="url(#fl6)" opacity={0.55} style={{ mixBlendMode: "screen" }} />}
      {t >= C.compareA - 0.5 && <ellipse cx={W / 2} cy={HH / 2 - 100} rx={680} ry={480} fill="url(#fl6)" opacity={0.45} style={{ mixBlendMode: "screen" }} />}
      {showPapers && <>{text(mPos.x, mPos.y, ["DON'T SLEEP", "NEAR YOUR", "CELLMATE."], fa)}{text(aPos.x, aPos.y, ["DON'T SLEEP", "NEAR YOUR", "CELLMATE."], fa)}</>}
      {t > C.textA && text(960, 540, ["GOODNIGHT,", "48."], l3, -4, 0.05)}
      {streaks}
      <rect width={W} height={HH} fill="url(#vig6)" opacity={0.65} />
    </svg>
  );
};
const abelHeadPos = (t: number): V3 => abelHeadP(t);

export const ColumnP6Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P6_FPS;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) contrast(1.04)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig6 t={t} />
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
