// The Column · Phần 4 "NGƯỜI RƠI" (H4.01–H4.09, 22 s) — phong cách A. Sơ đồ: locations/column/plan.json (lỗ giữa phòng ±1,15 m, góc Đông-Nam z,x ≈ 2,9).
// ABEL túm cổ áo TÔI đập vào tường, tiếng hét từ trên, người rơi vụt qua lỗ, ABEL buông tay, tiếng va xa, mảnh giấy lượn xuống mép lỗ,
// TÔI chộp kịp + bật đèn pin, đọc chữ, ABEL lăm dao hỏi "What's it say?", TÔI vo giấy, lùi về góc. Toạ độ như Cell.tsx (x Đông, y lên, z Nam; yaw 0 nhìn −z).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, F, HH, HIPJ, Part, SKIN_ME, ToonHand, ToonMan, W, kf, sec, useConc, bmatX, type Pose } from "./Toon";
import { FlashHand } from "./Part2";
import { G } from "../../character/materials";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);
const mixP = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
function lerpA(a: number, b: number, k: number) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; }

export const P4_FPS = 30;
// scripts/column_p4_assets.py đọc khối này bằng regex (JSON)
export const CTL4 = {
  "dur": 22.0,
  "slam": 0.95, "line1": 0.7, "line2": 4.2, "fallA": 5.4, "releaseA": 5.5, "impact": 7.4,
  "paperA": 7.6, "landA": 9.4, "slideA": 9.9, "grabA": 10.6, "flashA": 11.35, "textA": 12.0, "textB": 15.0,
  "knifeA": 15.2, "line3": 17.3, "crumpleA": 19.3, "line4": 19.4, "cornerA": 19.9, "cornerB": 21.2
};
const C = CTL4;
export const COLP4_DURATION_S = C.dur;

// ---------------------------------------------------------------- ABEL
const ABEL_SC = 0.92;
const ABEL_KEYS: number[][] = [[0, 0.95, 1.55], [0.7, 0.45, 1.85], [1.2, 0.05, 2.05], [5.2, 0.05, 2.05], [6.6, 0.6, 1.8], [9.5, 0.85, 1.5], [12.0, 1.0, 2.0], [14.5, 1.0, 2.2], [19.9, 1.0, 2.3], [21.4, 1.8, 2.5], [22, 1.8, 2.5]];
const abelXZ = (t: number): [number, number] => { const k = kf(t, ABEL_KEYS.map(([a, x, z]) => [a, x, z])); return [k[0], k[1]]; };
const abelState = (t: number) => {
  const [x, z] = abelXZ(t), [x0, z0] = abelXZ(t - 0.05);
  const sp = Math.hypot(x - x0, z - z0) / 0.05;
  const walking = sp > 0.08;
  const ph = t * 6.3;
  const hip: V3 = [x, 0.8 - 0.02 * (walking ? Math.abs(Math.sin(ph * 0.5)) : 0), z];
  const cam = camPos(t);
  const toMe = Math.atan2(cam[0] - x, cam[2] - z);
  const toHole = Math.atan2(0.2 - x, 0.2 - z);
  const ry = lerpA(toMe, toHole, smooth(t, 5.4, 6.2) * (1 - smooth(t, 8.6, 9.2)) + smooth(t, 9.2, 9.8) * (1 - smooth(t, 14.0, 14.8)) * 0.3);
  return { hip, ry, walking, ph };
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

// ---------------------------------------------------------------- người rơi & mảnh giấy
const FALL_X = 0.25, FALL_Z = 0.15;
const fallY = (t: number) => 3.6 - 13 * (t - C.fallA) ** 2;
const paperAt = (t: number): { p: V3; r: V3 } => {
  if (t < C.paperA) return { p: [0.5, 3.2, 0.5], r: [0, 0, 0] };
  if (t < C.landA) {
    const u = (t - C.paperA) / (C.landA - C.paperA);
    const e = 1 - (1 - u) * (1 - u) * 0.3 - 0.7 * (1 - u); // rơi chậm dần
    const y = lerp(3.2, 0.012, u * (0.55 + 0.45 * u));
    void e;
    return { p: [lerp(0.5, 0.3, u) + 0.28 * Math.sin(u * 9) * (1 - u), y, lerp(0.5, 1.2, u) + 0.2 * Math.cos(u * 7) * (1 - u)], r: [0.9 * Math.sin(u * 11), u * 12, 0.7 * Math.cos(u * 8) * (1 - u)] };
  }
  const slide = smooth(t, C.slideA, C.slideA + 0.5) * (1 - smooth(t, C.grabA - 0.1, C.grabA));
  const flap = Math.sin(t * 22) * 0.35 * slide;
  return { p: [0.3, 0.012 + 0.01 * Math.abs(flap), lerp(1.2, 1.08, slide)], r: [-flap * 1.2, 12 * 1.0, 0] };
};

// ---------------------------------------------------------------- máy quay
function camPos(t: number): V3 {
  const k = kf(t, [
    [0, 0.05, 0.9, 1.6], [0.5, 0.05, 0.95, 1.7], [0.95, -0.2, 1.0, 2.9], [8.0, -0.2, 1.0, 2.9], [9.8, 0.0, 1.0, 2.7],
    [10.8, 0.3, 0.5, 1.75], [14.5, 0.3, 0.5, 1.75], [15.5, 0.3, 1.0, 1.7], [17.0, 0.3, 1.0, 1.7], [19.9, 0.5, 1.0, 1.9], [21.4, 2.7, 1.0, 2.7], [22, 2.7, 1.0, 2.7],
  ].map(([a, x, y, z]) => [a, x, y, z]));
  return [k[0], k[1], k[2]];
}
const abelHeadP = (t: number): V3 => { const s = abelState(t); return [s.hip[0], s.hip[1] + 0.74 * ABEL_SC, s.hip[2]]; };
const camTarget = (t: number): V3 => {
  const fy = Math.max(fallY(t), -6);
  const pp = paperAt(t).p;
  const keys: [number, V3][] = [
    [0.0, abelHeadP(t)], [3.2, abelHeadP(t)], [3.8, [0.25, 3.2, 0.2]], [5.2, [0.25, 3.0, 0.2]], [5.6, [FALL_X, fy, FALL_Z]], [6.2, [FALL_X, fy, FALL_Z]],
    [6.5, [0.25, -3.0, 0.2]], [7.6, [0.25, -3.0, 0.2]], [8.0, [0.3, 2.6, 0.5]], [8.4, pp], [9.5, pp], [10.4, pp], [10.9, [0.3, 0.1, 1.05]], [11.8, [0.3, 0.1, 1.05]],
    [12.4, [0.3, 0.1, 1.2]], [14.6, [0.3, 0.1, 1.2]], [15.4, abelHeadP(t)], [22, abelHeadP(t)],
  ];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return mixP(a[1], b[1], smooth(t, a[0], b[0]));
};
const camShake = (t: number) => {
  const slam = Math.exp(-Math.max(0, t - C.slam) * 6) * (t > C.slam ? 1 : 0) * 0.05;
  const scream = smooth(t, 4.1, 5.5) * (1 - smooth(t, 5.8, 6.4)) * 0.012;
  const imp = Math.exp(-Math.max(0, t - C.impact) * 5) * (t > C.impact ? 1 : 0) * 0.012;
  return slam + scream + imp;
};
export const camAt4 = (t: number) => {
  const pos = camPos(t), tg = camTarget(t), sh = camShake(t);
  const p: V3 = [pos[0] + Math.sin(t * 47) * sh, pos[1] + Math.sin(t * 1.5) * 0.004 + Math.sin(t * 61 + 1) * sh * 1.2 - (t > 0.8 && t < 1.2 ? 0.05 * Math.sin((t - 0.8) * Math.PI / 0.4) : 0), pos[2]];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 0.9) * 0.3 + (t > 0.9 && t < 1.3 ? 6 * Math.sin((t - 0.9) * Math.PI / 0.4) : 0);
  const pitch = (Math.asin(f.y) * 180) / Math.PI + Math.sin(t * 1.1 + 1) * 0.4 + (t > 0.9 && t < 1.3 ? 7 * Math.sin((t - 0.9) * Math.PI / 0.4) : 0);
  const roll = Math.sin(t * 39) * 60 * sh + (t > 0.9 && t < 1.5 ? 6 * Math.sin((t - 0.9) * Math.PI / 0.6) : 0) + (t > C.knifeA && t < C.knifeA + 1.0 ? 2 * Math.sin((t - C.knifeA) * 3) : 0);
  return { pos: p, yaw, pitch, roll };
};
const camM4 = (t: number) => {
  const c = camAt4(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig4: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt4(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- cảnh
const FALL_LOOK = { skin: "#d9a98a", hair: "#3a2c22", hairStyle: "bald" as const, stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2a2420", iris: "#3a4a5a", eye: 1, brow: 1 };
const ME_LOOK = { skin: SKIN_ME, hair: "#2a1f1a", hairStyle: "bald" as const, stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2a2420", iris: "#4a3a2a", eye: 1, brow: 1 };
const Paper: React.FC<{ pos: V3; rot: V3; s?: number; crumple?: number }> = ({ pos, rot, s = 1, crumple = 0 }) => (
  <group position={pos} rotation={rot} scale={[s * (1 - 0.7 * crumple), s * (1 - 0.5 * crumple) + 0.0001, s * (1 - 0.7 * crumple)]}>
    <Part g={G.box(0.2, 0.004 + 0.05 * crumple, 0.28)} c="#e9e2c8" ow={0.004} />
  </group>
);
const Dust: React.FC<{ t: number; cam: V3 }> = ({ t, cam }) => {
  const a = Math.max(smooth(t, C.slam, C.slam + 0.1) * (1 - smooth(t, C.slam + 1.2, C.slam + 2.2)), smooth(t, C.fallA, C.fallA + 0.2) * (1 - smooth(t, C.fallA + 1.4, C.fallA + 2.2)));
  if (a < 0.02) return null;
  const ps: React.ReactNode[] = [];
  for (let i = 0; i < 28; i++) {
    const r1 = Math.abs(Math.sin(i * 5.17) * 977.1) % 1, r2 = Math.abs(Math.sin(i * 9.31) * 631.3) % 1, r3 = Math.abs(Math.sin(i * 3.77) * 411.9) % 1;
    const y = cam[1] + 0.9 - ((t * 0.6 + r3 * 1.4) % 1.4);
    ps.push(<mesh key={i} position={[cam[0] + (r1 - 0.5) * 1.6, y, cam[2] + (r2 - 0.9) * 1.4]} material={bmatX("#c9c4b4", 1)}><boxGeometry args={[0.012, 0.012, 0.012]} /></mesh>);
  }
  return <>{ps}</>;
};

const World: React.FC<{ t: number }> = ({ t }) => {
  const { c: cam, q, m } = camM4(t);
  const inv = useMemo(() => m.clone().invert(), [t]); // eslint-disable-line react-hooks/exhaustive-deps
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);
  const st = abelState(t);
  // ----- ABEL
  const wk = st.walking ? Math.sin(st.ph) : 0, wc = st.walking ? Math.cos(st.ph) : 0;
  const leg = (s: 1 | -1) => st.walking ? [-s * 0.55 * wk, 0, 0.7 * Math.max(0, s * wc), 0] : [0, 0, 0, 0];
  const spk = (t > C.line1 + 0.1 && t < C.line1 + 2.9) || (t > C.line3 + 0.1 && t < C.line3 + 1.4) ? 0.4 + 0.6 * Math.abs(Math.sin(t * 15)) : 0;
  const grab = smooth(t, C.slam - 0.35, C.slam - 0.05) * (1 - smooth(t, C.releaseA, C.releaseA + 0.35));
  const knife = smooth(t, C.knifeA, C.knifeA + 0.5);
  const lean = 0.12 + 0.3 * grab * (1 - smooth(t, 2.0, 3.0) * 0.5);
  const collar = scr(W / 2 + 60, 900, 0.34).applyMatrix4(m);
  const ik = ikArm(collar, st.hip, st.ry, lean, 0);
  const aRidle: V3 = [-0.3 + Math.sin(t * 2.2) * 0.04, -0.12, -0.5];
  const aRknife: V3 = [-1.15, -0.25, -1.1];
  let aR = aRidle.map((v, i) => lerp(v, ik[i], grab)) as V3;
  aR = aR.map((v, i) => lerp(v, aRknife[i], knife)) as V3;
  const lookUp = smooth(t, 3.4, 3.9) * (1 - smooth(t, 6.4, 6.9));
  const abel: Partial<Pose> = {
    lean, twist: Math.sin(t * 0.7) * 0.05,
    hx: 0.15 - 0.4 * lookUp + (spk > 0 ? Math.sin(t * 6) * 0.06 : 0), hy: Math.sin(t * 0.8) * 0.1, hz: Math.sin(t * 0.6) * 0.05,
    aR, aL: [st.walking ? 0.55 * wk : -0.35 - 0.9 * grab + (spk > 0 ? Math.sin(t * 5) * 0.2 : 0), 0.12, st.walking ? -0.3 : -0.8 - 0.4 * grab],
    lR: leg(1) as any, lL: leg(-1) as any, mouth: spk, blink: (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [Math.sin(t * 1.3) * 0.4, -0.3],
    brows: spk > 0 ? 0.8 : 0.3, knife,
  };
  // ----- người rơi
  const fy = fallY(t);
  const fallVis = t > C.fallA - 0.3 && fy > -8;
  const tum = (t - C.fallA);
  const faller = fallVis ? <group position={[FALL_X, fy, FALL_Z]} rotation={[0.5 * Math.sin(tum * 6), tum * 4, 0.3 * Math.sin(tum * 8)]}>
    <ToonMan look={FALL_LOOK} hip={[0, 0, 0]} ry={0} pose={{ lean: 0.2, aR: [-2.7 + Math.sin(tum * 20) * 0.3, 0.4, 0], aL: [-2.6 + Math.sin(tum * 18) * 0.3, -0.4, 0], lR: [0.6 * Math.sin(tum * 14), 0, 0.5, 0], lL: [-0.6 * Math.sin(tum * 14), 0, 0.5, 0], mouth: 1, brows: 1, eye: [0, 0] }} />
  </group> : null;
  // ----- giấy
  const pa = paperAt(t);
  const held = t >= C.grabA + 0.5 && t < C.crumpleA + 1.2;
  const grabK = smooth(t, C.grabA - 0.5, C.grabA + 0.1);
  const liftK = smooth(t, C.grabA + 0.1, C.grabA + 0.9);
  const crum = smooth(t, C.crumpleA, C.crumpleA + 0.6);
  // ----- tay TÔI
  const brea = Math.sin(t * 1.5) * 4;
  const wL = grabK * (1 - liftK);
  const lk = kf(t, [[0, 420, 1400], [C.grabA - 0.6, 420, 1400], [C.grabA + 1.0, 780, 820], [C.crumpleA - 0.2, 780, 820], [C.crumpleA + 0.4, 700, 900], [C.crumpleA + 1.0, 520, 1150], [C.crumpleA + 1.7, 420, 1400], [30, 420, 1400]]);
  const dep = 0.46;
  const lvCam = scr(lk[0], lk[1] + brea * 0.5, dep);
  const lv = lvCam.lerp(v3([pa.p[0], pa.p[1] + 0.03, pa.p[2]]).applyMatrix4(inv), wL);
  const rk = kf(t, [[0, 1440, 1400], [C.flashA - 0.7, 1440, 1400], [C.flashA - 0.1, 1330, 800], [C.knifeA + 0.3, 1330, 800], [C.knifeA + 1.0, 1440, 1400], [30, 1440, 1400]]);
  const rv = scr(rk[0], rk[1] + brea * 0.4, 0.46);
  const mk = (v: THREE.Vector3, ang: number) => ({ pos: toW(v), q: q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -deg(ang), "ZXY"))) });
  const Lh = mk(lv, 14), Rh = mk(rv, -20);
  const flashOn = sec(t, C.flashA, C.knifeA + 0.9);
  const rShow = t > C.flashA - 0.8 && t < C.knifeA + 1.1;
  // giấy trong tay (toạ độ camera, đọc được) → thế giới
  const paperCam = scr(W / 2 - 20, 560, 0.42);
  const pPosH = toW(paperCam);
  const pQ = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.06, 0, deg(-4))));
  const pRotH = new THREE.Euler().setFromQuaternion(pQ);
  const heldPos = pPosH.clone().lerp(toW(scr(700, 980, 0.45)), crum * (1 - smooth(t, C.crumpleA + 0.8, C.crumpleA + 1.2)));
  const showLegs = t < 0.9;
  const fyw = deg(cam.yaw) + Math.PI;
  const fwdv = new THREE.Vector3(-Math.sin(deg(cam.yaw)), 0, -Math.cos(deg(cam.yaw)));
  const mePose: Partial<Pose> = { lean: 0.05, lR: [-0.3, -0.07, 0.2, 0], lL: [-0.2, 0.07, 0.3, 0] };
  return <>
    {showLegs && <ToonMan look={ME_LOOK} pose={mePose} hip={[cam.pos[0] - fwdv.x * 0.12, 0.8, cam.pos[2] - fwdv.z * 0.12]} ry={fyw} body />}
    <ToonMan look={ABEL} pose={abel} hip={st.hip} ry={st.ry} />
    {faller}
    {!held && t < C.grabA + 0.5 && t > C.paperA - 0.05 && <Paper pos={pa.p} rot={pa.r} />}
    {held && t < C.crumpleA + 1.2 && <Paper pos={[heldPos.x, heldPos.y, heldPos.z]} rot={[pRotH.x, pRotH.y, pRotH.z]} crumple={crum} />}
    <Dust t={t} cam={cam.pos} />
    {(t > C.grabA - 0.7 && t < C.crumpleA + 1.9) && <ToonHand pos={Lh.pos} q={Lh.q} curl={held ? 0.85 : 0.55} side={-1} />}
    {rShow && <FlashHand pos={Rh.pos} q={q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.15, 0)))} press={Math.max(0, 1 - Math.abs(t - C.flashA) * 5)} on={flashOn} />}
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const showText = t > C.textA && t < C.textB + 4.2 && t < C.crumpleA - 0.1;
  const a = Math.min(smooth(t, C.textA, C.textA + 0.5), 1 - smooth(t, C.crumpleA - 0.5, C.crumpleA - 0.1));
  const px = (w: number) => (F * w) / 0.42;
  const beam = sec(t, C.flashA, C.knifeA + 0.9);
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {beam > 0.01 && <radialGradient id="fl" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff2c8" stopOpacity="0.55" /><stop offset="100%" stopColor="#fff2c8" stopOpacity="0" /></radialGradient>}
      {beam > 0.01 && <ellipse cx={W / 2 - 20} cy={560} rx={px(0.46)} ry={px(0.34)} fill="url(#fl)" opacity={beam * 0.9} style={{ mixBlendMode: "screen" }} />}
      {showText && (
        <g transform={`translate(${W / 2 - 20},560) rotate(-4)`} opacity={a}>
          {["DON'T SLEEP", "NEAR YOUR", "CELLMATE."].map((s, i) => (
            <text key={i} x={0} y={px(0.003) + (i - 1) * px(0.075)} textAnchor="middle" fontFamily="DejaVu Sans, sans-serif" fontWeight={700} fontStyle="italic" fontSize={px(0.034)} fill="#2a1d18" transform={`rotate(${(i - 1) * 1.6})`}>{s}</text>
          ))}
        </g>
      )}
      <rect width={W} height={HH} fill="#05070a" opacity={0.3} />
      <rect width={W} height={HH} fill="url(#vig4)" opacity={0.6} />
      <defs><radialGradient id="vig4" cx="50%" cy="50%" r="75%"><stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="1" /></radialGradient></defs>
    </svg>
  );
};

export const ColumnP4Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P4_FPS;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) contrast(1.04)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig4 t={t} />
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
