// The Column · Phần 5 "ĐÊM ĐỎ" (H5.01–H5.10, 22 s) — phong cách A. TÔI nằm nghiêng quay mặt vào tường Đông (x=3,4), Abel ngáy rồi rón rén tới,
// bóng Abel + tay + dao trên tường, TÔI quay lại bật đèn pin, hét "Back off!", đạp vào ngực, Abel lùi trượt gót ở mép lỗ (cạnh Đông x=1,15, |z|<1,15).
// Toạ độ như Cell.tsx (x Đông, y lên, z Nam; yaw 0 nhìn −z).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, F, HH, HIPJ, Part, W, kf, sec, useConc } from "./Toon";
import { ToonMan } from "./Toon";
import { FlashHand } from "./Part2";
import { G } from "../../character/materials";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);
const mixP = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
function lerpA(a: number, b: number, k: number) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; }

export const P5_FPS = 30;
// scripts/column_p5_assets.py đọc khối này bằng regex (JSON)
export const CTL5 = {
  "dur": 22.0,
  "lightsOut": 0.9, "line1": 2.3, "snoreA": 4.0, "snoreB": 6.3, "step1": 8.0, "step2": 8.8,
  "shadowA": 8.6, "reachA": 10.5, "glint": 11.2, "turnA": 12.4, "turnB": 14.2, "flashA": 13.2,
  "line2": 15.2, "kickA": 16.0, "hitA": 16.35, "slipA": 18.6, "dur2": 22.0
};
const C = CTL5;
export const COLP5_DURATION_S = C.dur;

// ---------------------------------------------------------------- ABEL
const ABEL_SC = 0.92;
const ABEL_KEYS: number[][] = [[0, 1.8, 2.5], [1.0, 1.8, 2.5], [8.0, 1.2, 2.6], [11.5, 1.9, 1.3], [12.4, 1.9, 1.2], [16.35, 1.9, 1.2], [17.2, 1.55, 1.05], [18.6, 1.25, 1.0], [19.4, 1.14, 1.0], [22, 1.08, 1.0]];
const abelXZ = (t: number): [number, number] => { const k = kf(t, ABEL_KEYS.map(([a, x, z]) => [a, x, z])); return [k[0], k[1]]; };
const abelState = (t: number) => {
  const [x, z] = abelXZ(t), [x0, z0] = abelXZ(t - 0.05);
  const sp = Math.hypot(x - x0, z - z0) / 0.05;
  const walking = sp > 0.08;
  const ph = t * 5.0 + (t > 8 && t < 12 ? 0 : 0);
  const slip = smooth(t, C.slipA, C.slipA + 0.5);
  const hip: V3 = [x, 0.8 - 0.02 * (walking ? Math.abs(Math.sin(ph * 0.5)) : 0) - 0.25 * slip, z];
  const cam = camPos(t);
  const ry = Math.atan2(cam[0] - x, cam[2] - z);
  return { hip, ry, walking, ph, slip };
};

// ---------------------------------------------------------------- máy quay
const lieP: V3 = [2.9, 0.28, 1.1];
function camPos(t: number): V3 {
  const k = kf(t, [
    [0, 2.7, 1.0, 2.7], [1.8, lieP[0], lieP[1], lieP[2]], [12.4, lieP[0], lieP[1], lieP[2]], [14.2, 2.95, 0.62, 1.1],
    [15.9, 2.95, 0.62, 1.1], [16.5, 3.1, 0.55, 1.1], [22, 3.1, 0.55, 1.1],
  ].map(([a, x, y, z]) => [a, x, y, z]));
  return [k[0], k[1], k[2]];
}
const abelHeadP = (t: number): V3 => { const s = abelState(t); return [s.hip[0], s.hip[1] + 0.74 * ABEL_SC, s.hip[2]]; };
const camTarget = (t: number): V3 => {
  const wall: V3 = [3.4, 0.33, 1.1];
  const keys: [number, V3][] = [
    [0.0, [1.8, 1.45, 2.5]], [1.0, [1.8, 1.45, 2.5]], [1.9, wall], [12.3, wall], [13.4, abelHeadP(t)], [22, abelHeadP(t)],
  ];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return mixP(a[1], b[1], smooth(t, a[0], b[0]));
};
const camShake = (t: number) => {
  const turn = smooth(t, C.turnA, C.turnA + 0.4) * (1 - smooth(t, C.turnB, C.turnB + 0.4)) * 0.006;
  const kick = Math.exp(-Math.max(0, t - C.kickA) * 4) * (t > C.kickA ? 1 : 0) * 0.03;
  const shout = smooth(t, C.line2, C.line2 + 0.2) * (1 - smooth(t, C.line2 + 1.2, C.line2 + 1.5)) * 0.008;
  return turn + kick + shout;
};
const rollBase = (t: number) => {
  const r = kf(t, [[0, 0], [1.8, 74], [12.3, 74], [13.6, 8], [15.9, 8], [16.6, -4], [22, -4]]);
  return r[0];
};
export const camAt5 = (t: number) => {
  const pos = camPos(t), tg = camTarget(t), sh = camShake(t);
  const breathe = Math.sin(t * 1.4) * 0.006;
  const p: V3 = [pos[0] + Math.sin(t * 47) * sh, pos[1] + breathe + Math.sin(t * 61 + 1) * sh * 1.2, pos[2]];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 0.9) * 0.3;
  const pitch = (Math.asin(f.y) * 180) / Math.PI + Math.sin(t * 1.1 + 1) * 0.4;
  const roll = rollBase(t) + Math.sin(t * 39) * 60 * sh + (t > C.kickA && t < C.kickA + 0.6 ? -6 * Math.sin((t - C.kickA) * Math.PI / 0.6) : 0);
  return { pos: p, yaw, pitch, roll };
};
const camM5 = (t: number) => {
  const c = camAt5(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig5: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt5(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- cảnh 3D
const World: React.FC<{ t: number }> = ({ t }) => {
  const { c: cam, q, m } = camM5(t);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const st = abelState(t);
  const abelVis = t > C.turnA - 0.6 || t < 1.4;
  // ----- ABEL
  const wk = st.walking ? Math.sin(st.ph) : 0, wc = st.walking ? Math.cos(st.ph) : 0;
  const leg = (s: 1 | -1) => st.walking ? [-s * 0.55 * wk, 0, 0.7 * Math.max(0, s * wc), 0] : [0, 0, 0, 0];
  const slip = st.slip;
  const knife = smooth(t, C.turnA - 1.0, C.turnA - 0.4) * (1 - smooth(t, C.hitA, C.hitA + 0.6) * 0.0);
  const squint = smooth(t, C.flashA, C.flashA + 0.25);
  const hitK = smooth(t, C.hitA, C.hitA + 0.25);
  const wind = Math.sin(t * 14) * slip;
  const aRraise: V3 = [-2.3, -0.3, -0.9];
  const aRrest: V3 = [-0.3, -0.12, -0.5];
  const aR = aRrest.map((v, i) => lerp(v, aRraise[i], knife * (1 - hitK * 0.7))).map((v, i) => i === 0 ? v + wind * 0.8 : v) as V3;
  const aL: V3 = [lerp(-0.35, -2.1, squint * (1 - hitK)) + wind * 0.9 * -1 + (st.walking ? 0.55 * wk : 0), 0.12 + 0.5 * slip, lerp(-0.8, -1.7, squint * (1 - hitK))];
  const lean = 0.12 + 0.1 * smooth(t, 9.5, 11.5) - 0.7 * slip - 0.25 * hitK * (1 - slip);
  const abel = {
    lean, twist: Math.sin(t * 0.7) * 0.05, hx: 0.1 + 0.2 * slip, hy: Math.sin(t * 0.8) * 0.1, hz: 0,
    aR, aL, lR: leg(1) as any, lL: leg(-1) as any, mouth: slip > 0.3 ? 0.8 : 0, blink: squint > 0.5 && t < C.hitA + 0.8 ? 0.08 : (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1,
    eye: [0, -0.2], brows: slip > 0.2 ? 1 : squint > 0.5 ? 0.9 : 0.3, knife,
  };
  // ----- tay đèn pin & chân đạp (toạ độ camera)
  const brea = Math.sin(t * 1.5) * 3;
  const fk = kf(t, [[0, 1100, 1700], [C.turnA - 0.2, 960, 1180], [C.flashA, 1220, 820], [30, 1220, 820]]);
  const fv = scr(fk[0], fk[1] + brea, 0.46);
  const showF = t > 1.6;
  const kickT = smooth(t, C.kickA, C.hitA) * (1 - smooth(t, C.hitA + 0.1, C.hitA + 0.55));
  const footV = scr(900, 1250, 0.45).lerp(scr(950, 560, 1.0), kickT);
  const footW = toW(footV);
  const legQ = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.2, 0, 0)));
  const flashQ = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.15, 0)));
  const flashOn = sec(t, C.flashA, 30);
  return <>
    {abelVis && <ToonMan look={ABEL} pose={abel as any} hip={st.hip} ry={st.ry} />}
    {showF && <FlashHand pos={toW(fv)} q={flashQ} press={Math.max(0, 1 - Math.abs(t - C.flashA) * 5)} on={flashOn} />}
    {kickT > 0.01 && <group position={footW} quaternion={legQ}>
      <Part g={G.capsule(0.07, 0.55)} c="#e6e3d6" st="#1c1f22" p={[0, 0.3, 0]} ow={0.008} />
      <Part g={G.box(0.12, 0.1, 0.26)} c="#2a2420" p={[0, -0.02, -0.04]} ow={0.008} />
    </group>}
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D: bóng trên tường, đèn pin, đèn đỏ
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m } = camM5(t);
  const inv = m.clone().invert();
  const pr = (p: V3) => { const v = v3(p).applyMatrix4(inv); const d = -v.z; return d > 0.05 ? `${(W / 2 + (F * v.x) / d).toFixed(1)},${(HH / 2 - (F * v.y) / d).toFixed(1)}` : null; };
  const poly = (pts: [number, number][]) => { const o = pts.map(([z, y]) => pr([3.39, y, z])); return o.every(Boolean) ? o.join(" ") : null; };
  // lưới đèn: sáng → phụt tắt → đỏ mờ
  const dark = smooth(t, C.lightsOut, C.lightsOut + 0.05);
  const blackout = sec(t, C.lightsOut, C.lightsOut + 0.18) * 0.85;
  const red = dark * 0.9;
  // bóng Abel
  const sA = smooth(t, C.shadowA, C.glint + 1.0);
  const sc = lerp(0.3, 0.8, sA);
  const z0 = lerp(1.5, 1.1, sA);
  const vis = sec(t, C.shadowA, C.turnA - 0.3) * 1;
  const reach = smooth(t, C.reachA, C.glint);
  const sh: React.ReactNode[] = [];
  if (vis > 0) {
    const ell = (cz: number, cy: number, rz: number, ry2: number) => Array.from({ length: 14 }, (_, i) => [cz + rz * Math.cos((i / 14) * Math.PI * 2), cy + ry2 * Math.sin((i / 14) * Math.PI * 2)] as [number, number]);
    const head = poly(ell(z0, 1.55 * sc * 0.9 + 0.1, 0.1 * sc, 0.12 * sc));
    const torso = poly([[z0 - 0.19 * sc, 1.35 * sc], [z0 + 0.19 * sc, 1.35 * sc], [z0 + 0.15 * sc, 0.75 * sc], [z0 - 0.15 * sc, 0.75 * sc]]);
    const legs = poly([[z0 - 0.15 * sc, 0.8 * sc], [z0 + 0.15 * sc, 0.8 * sc], [z0 + 0.12 * sc, 0.0], [z0 + 0.02 * sc, 0.0], [z0, 0.4 * sc], [z0 - 0.02 * sc, 0.0], [z0 - 0.12 * sc, 0.0]]);
    const armEnd: [number, number] = [z0 - lerp(0.2, 1.0, reach) * sc, lerp(0.8, 1.45, reach) * sc];
    const arm = poly([[z0 - 0.17 * sc, 1.32 * sc], [z0 - 0.12 * sc, 1.22 * sc], [armEnd[0] + 0.04 * sc, armEnd[1] - 0.05 * sc], [armEnd[0] - 0.03 * sc, armEnd[1] + 0.05 * sc]]);
    const blade = reach > 0.3 ? poly([[armEnd[0], armEnd[1] + 0.04 * sc], [armEnd[0] - 0.05 * sc, armEnd[1] + 0.3 * sc], [armEnd[0] + 0.02 * sc, armEnd[1] + 0.04 * sc]]) : null;
    const gl = sec(t, C.glint, C.glint + 0.45);
    [legs, torso, head, arm].forEach((p, i) => p && sh.push(<polygon key={i} points={p} fill="#06080a" opacity={0.78 * vis} />));
    if (blade) sh.push(<polygon key="b" points={blade} fill={gl > 0 ? "#ff6a55" : "#2b0f0f"} opacity={0.95 * vis} />);
  }
  const beam = sec(t, C.flashA, 30);
  const sq = smooth(t, C.flashA, C.flashA + 0.3);
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="vig5" cx="50%" cy="50%" r="75%"><stop offset="45%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="1" /></radialGradient>
        <radialGradient id="fl5" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff2c8" stopOpacity="0.8" /><stop offset="60%" stopColor="#fff2c8" stopOpacity="0.25" /><stop offset="100%" stopColor="#fff2c8" stopOpacity="0" /></radialGradient>
        <filter id="blur5"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <g filter="url(#blur5)">{sh}</g>
      <rect width={W} height={HH} fill="#050202" opacity={0.1 + 0.35 * dark} />
      <rect width={W} height={HH} fill="#ff2a14" opacity={0.22 * red} style={{ mixBlendMode: "screen" }} />
      {beam > 0 && t > C.turnA && <ellipse cx={W / 2 - 40} cy={HH / 2 - 120} rx={520} ry={400} fill="url(#fl5)" opacity={0.5 * (1 - 0.3 * sq)} style={{ mixBlendMode: "screen" }} />}
      <rect width={W} height={HH} fill="url(#vig5)" opacity={0.65} />
      <rect width={W} height={HH} fill="#000" opacity={blackout} />
      {/* chớp mắt: lờ đờ buồn ngủ rồi giật mở */}
      {t > 4.0 && t < 6.2 && <rect width={W} height={HH} fill="#000" opacity={0.5 * Math.pow(Math.sin(((t - 4.0) / 2.2) * Math.PI * 1.5), 2)} />}
    </svg>
  );
};

export const ColumnP5Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P5_FPS;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) contrast(1.04)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig5 t={t} />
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
