// The Column · Phần 7 "THÁNG MỚI" (H7.01–H7.10, 25,6 s) — phong cách A. Khí ngủ phun từ khe chân tường bốn phía, Abel ho ("No! It's too early!"),
// TÔI bịt miệng, chao đảo, ngã nghiêng nhìn số 48 loang rồi tối (mắt nhắm), mở mắt ở tầng 171: lạnh, hơi thở, ruồi, số 171 trên tường,
// Abel co ro góc Tây-Bắc, khay xuống trống trơn chỉ còn vệt mỡ, Abel: "Nothing reaches this far down. Nothing... except them."
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, F, HH, Part, ToonHand, ToonMan, W, kf, sec, useConc } from "./Toon";
import { G } from "../../character/materials";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);
const mixP = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export const P7_FPS = 30;
// scripts/column_p7_assets.py đọc khối này bằng regex (JSON)
export const CTL7 = {
  "dur": 25.6,
  "hissA": 0.2, "smokeA": 1.0, "line1": 2.2, "coverA": 4.2, "coverB": 6.3, "fallA": 6.0, "fallB": 7.0, "closeA": 7.6, "black": 8.3,
  "openA": 9.4, "openB": 11.6, "fliesA": 10.8, "fliesB": 14.2, "numA": 12.4, "line2": 13.2, "turnA": 15.6, "sobA": 15.9,
  "chainA": 17.0, "bang": 18.4, "line3": 19.6
};
const C = CTL7;
export const COLP7_DURATION_S = C.dur;
const awake2 = (t: number) => t > C.black + 0.2;

// ---------------------------------------------------------------- ABEL
const abelAt = (t: number) => {
  if (!awake2(t)) {
    const cough = t > C.smokeA + 0.6 ? Math.abs(Math.sin(t * 7)) : 0;
    const slump = smooth(t, 6.4, 7.6);
    return { hip: [1.2, 0.15, 2.45] as V3, ry: Math.atan2(2.5 - 1.2, 1.2 - 2.45), lean: 0.25 + 0.35 * cough * (1 - slump) + 0.6 * slump, curl: false, cough };
  }
  return { hip: [-2.75, 0.15, -2.75] as V3, ry: Math.atan2(2.4 + 2.75, 1.2 + 2.75), lean: 0.55 - 0.3 * smooth(t, C.line3 - 0.4, C.line3 + 0.3), curl: true, cough: 0 };
};

// ---------------------------------------------------------------- khay
const TRAY_UP = 0.05;
const trayY = (t: number) => {
  if (t < C.chainA) return 12;
  const a = C.chainA + 0.3;
  if (t < C.bang) return Math.max(TRAY_UP, 9 - 9 * ((t - a) / (C.bang - a)) ** 2);
  const u = t - C.bang; return TRAY_UP + 0.15 * Math.exp(-u * 5) * Math.abs(Math.sin(u * 15));
};

// ---------------------------------------------------------------- máy quay
function camPos(t: number): V3 {
  const k = kf(t, [[0, 2.5, 0.55, 1.2], [C.fallA, 2.5, 0.5, 1.2], [C.fallB, 2.45, 0.18, 1.3], [C.numA, 2.45, 0.18, 1.3], [C.numA + 1.2, 2.4, 0.6, 1.2], [30, 2.4, 0.6, 1.2]].map(([a, x, y, z]) => [a, x, y, z]));
  return [k[0], k[1], k[2]];
}
const camTarget = (t: number): V3 => {
  const n48: V3 = [1.4, 1.75, -3.4];
  const keys: [number, V3][] = [
    [0, [2.1, 0.05, 1.15]], [0.5, [3.4, 0.3, 1.3]], [1.2, [3.4, 0.3, 1.3]], [1.8, [1.3, 0.75, 2.35]], [4.0, [1.3, 0.75, 2.35]], [5.0, [0.8, 0.9, -1.0]],
    [C.fallB, n48], [C.numA + 1.2, n48], [C.turnA, n48], [C.turnA + 0.8, [-2.75, 0.55, -2.75]], [C.chainA, [-2.75, 0.55, -2.75]], [C.chainA + 0.5, [0, 1.6, 0]],
    [C.bang - 0.2, [0, 0.0, 0]], [C.bang + 0.9, [0, 0.0, 0]], [C.line3 - 0.2, [-2.75, 0.7, -2.75]], [30, [-2.75, 0.7, -2.75]],
  ];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return mixP(a[1], b[1], smooth(t, a[0], b[0]));
};
const camAt7 = (t: number) => {
  const pos = camPos(t), tg = camTarget(t);
  const sway = smooth(t, C.coverA, C.coverA + 0.8) * (1 - smooth(t, C.fallB, C.fallB + 0.3));
  const bang = Math.exp(-Math.max(0, t - C.bang) * 4) * (t > C.bang ? 1 : 0) * 0.02;
  const p: V3 = [pos[0] + Math.sin(t * 47) * bang + Math.sin(t * 1.3) * 0.03 * sway, pos[1] + Math.sin(t * 1.4) * 0.006, pos[2]];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 1.7) * 6 * sway;
  const pitch = (Math.asin(f.y) * 180) / Math.PI + Math.sin(t * 1.1 + 1) * 3 * sway;
  const lie = smooth(t, C.fallA, C.fallB) * (1 - smooth(t, C.numA, C.numA + 1.2));
  const roll = 78 * lie + Math.sin(t * 2.1) * 8 * sway + Math.sin(t * 39) * 60 * bang;
  return { pos: p, yaw, pitch, roll };
};
const camM7 = (t: number) => {
  const c = camAt7(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig7: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt7(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- cảnh 3D
const SLITS: [V3, number][] = [];
[-2, 0, 2].forEach((u) => { SLITS.push([[3.39, 0.22, u], Math.PI / 2], [[-3.39, 0.22, u], Math.PI / 2], [[u, 0.22, 3.39], 0], [[u, 0.22, -3.39], 0]); });
const Tray: React.FC<{ t: number }> = ({ t }) => {
  const y = trayY(t);
  const tor = useMemo(() => G.torus(0.04, 0.012, Math.PI * 2), []);
  if (y > 11) return null;
  const links: React.ReactNode[] = [];
  [[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].forEach(([cx, cz], ci) => {
    for (let i = 0; i < 32; i++) { const ly = y + 0.1 + i * 0.12; if (ly > 8) continue; links.push(<group key={`${ci}-${i}`} position={[cx, ly, cz]} rotation={[0, (i % 2) * Math.PI / 2, 0]}><Part g={tor} c="#4d5356" ow={0.008} /></group>); }
  });
  return <>
    <group position={[0, y - 0.04, 0]}>
      <Part g={G.box(1.5, 0.08, 1.5)} c="#7c868b" ow={0.014} />
      <Part g={G.box(0.55, 0.006, 0.18)} c="#5a4630" p={[0.1, 0.043, 0.05]} r={[0, 0.4, 0]} ow={0} />
      <Part g={G.box(0.3, 0.006, 0.1)} c="#4a3a26" p={[-0.25, 0.043, -0.15]} r={[0, -0.3, 0]} ow={0} />
    </group>
    {links}
  </>;
};
const World: React.FC<{ t: number }> = ({ t }) => {
  const { q, m } = camM7(t);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const a = abelAt(t);
  const spk = (t > C.line1 + 0.1 && t < C.line1 + 3.2) || (t > C.line3 + 0.1 && t < C.line3 + 5.7) ? 0.4 + 0.6 * Math.abs(Math.sin(t * 15)) : 0;
  const shiver = a.curl ? Math.sin(t * 31) * 0.03 : 0;
  const sob = a.curl && t > C.sobA && t < C.line3 ? Math.abs(Math.sin(t * 5)) * 0.08 : 0;
  const abel = a.curl ? {
    lean: a.lean + sob, twist: shiver, hx: 0.35 - 0.35 * smooth(t, C.line3 - 0.4, C.line3 + 0.3), hy: 0, hz: 0,
    aR: [-1.1 + shiver, -0.35, -1.2], aL: [-1.1 - shiver, 0.35, -1.2], lR: [-1.5, -0.1, 2.0, 0], lL: [-1.5, 0.1, 2.0, 0],
    mouth: Math.max(spk, sob * 4), blink: (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [0, -0.2], brows: 1, knife: 0,
  } : {
    lean: a.lean, twist: 0, hx: 0.2 + 0.2 * a.cough, hy: 0, hz: 0,
    aR: [-1.6 * smooth(t, C.smokeA + 0.4, C.smokeA + 0.9), -0.3, -1.6], aL: [-0.4, 0.2, -0.6], lR: [-1.25, -0.07, 0.6, 0], lL: [-1.2, 0.07, 0.75, 0],
    mouth: Math.max(spk, a.cough * 0.8), blink: t > 6.4 ? 0.1 : (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [0, -0.3], brows: 1, knife: 0,
  };
  // tay TÔI bịt miệng
  const cov = smooth(t, C.coverA, C.coverA + 0.4) * (1 - smooth(t, C.coverB, C.coverB + 0.5));
  const hv = scr(lerp(560, 930, cov), lerp(1500, 900, cov), lerp(0.46, 0.2, cov));
  const hq = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0.2, -0.6)));
  return <>
    <ToonMan look={ABEL} pose={abel as any} hip={a.hip} ry={a.ry} />
    {SLITS.map(([p, r], i) => <Part key={i} g={G.box(0.5, 0.06, 0.03)} c="#14181a" p={p} r={[0, r, 0]} ow={0.006} />)}
    <Tray t={t} />
    {cov > 0.01 && <ToonHand pos={toW(hv)} q={hq} curl={0.35} side={-1} />}
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m } = camM7(t);
  const inv = m.clone().invert();
  const pr = (p: V3) => { const v = v3(p).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (F * v.x) / d, y: HH / 2 - (F * v.y) / d, d }; };
  const smoke = smooth(t, C.smokeA, 6.0) * (awake2(t) ? 0 : 1);
  const jets = sec(t, C.hissA + 0.3, C.black) * (awake2(t) ? 0 : 1);
  // mí mắt: nhắm 7,6–8,3, tối 8,3–9,4, mở hé 9,4–10,6, mở hẳn 11,6
  const lid = awake2(t) ? 1 - lerp(0, 0.55, smooth(t, C.openA, C.openA + 1.2)) - 0.45 * smooth(t, C.openB - 0.6, C.openB) : smooth(t, C.closeA, C.black);
  const cold = awake2(t) ? 1 : 0;
  const breathPh = ((t - 9.8) % 2.4) / 2.4;
  const breath = awake2(t) && t > 9.8 && t < 16 ? Math.sin(breathPh * Math.PI) ** 2 : 0;
  const flies = sec(t, C.fliesA, C.fliesB);
  const fl: React.ReactNode[] = [];
  if (flies > 0) for (let i = 0; i < 3; i++) {
    const fx = W / 2 + Math.sin(t * (2.1 + i) + i * 2) * (380 + i * 90) + Math.sin(t * 13 + i) * 30;
    const fy = HH / 2 + Math.cos(t * (1.7 + i * 0.5) + i) * (220 + i * 40) + Math.cos(t * 11 + i) * 25;
    const wing = Math.abs(Math.sin(t * 90 + i)) * 10;
    fl.push(<g key={i} transform={`translate(${fx},${fy})`}><ellipse rx={10} ry={7} fill="#0d0d0d" /><ellipse cx={-6} cy={-6} rx={9} ry={3 + wing * 0.3} fill="#b8c4c8" opacity={0.5} /><ellipse cx={6} cy={-6} rx={9} ry={3 + wing * 0.3} fill="#b8c4c8" opacity={0.5} /></g>);
  }
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="vig7" cx="50%" cy="50%" r="75%"><stop offset="45%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="1" /></radialGradient>
        <radialGradient id="jet7" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#eef2f0" stopOpacity="0.9" /><stop offset="100%" stopColor="#eef2f0" stopOpacity="0" /></radialGradient>
        <filter id="b7"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      {jets > 0 && <g filter="url(#b7)">{SLITS.map(([p], i) => { const s = pr([p[0] * 0.93, p[1] + 0.1, p[2] * 0.93]); if (s.d < 0.2) return null; const r = (F * (0.25 + 0.5 * smooth(t, C.hissA, 4))) / s.d; return <ellipse key={i} cx={s.x} cy={s.y - r * 0.3} rx={r * 1.3} ry={r} fill="url(#jet7)" opacity={0.8 * jets} />; })}</g>}
      <rect width={W} height={HH} fill="#e8ecea" opacity={0.6 * smoke} />
      <rect width={W} height={HH} fill="#050607" opacity={0.25} />
      {cold > 0 && <rect width={W} height={HH} fill="#7fa6c8" opacity={0.12} style={{ mixBlendMode: "multiply" }} />}
      {breath > 0.02 && <ellipse cx={W / 2} cy={HH - 140 - 120 * breathPh} rx={260 + 200 * breathPh} ry={120 + 80 * breathPh} fill="#f2f5f6" opacity={0.35 * breath} filter="url(#b7)" />}
      {fl}
      <rect width={W} height={HH} fill="url(#vig7)" opacity={0.6} />
      {lid > 0.001 && <>
        <rect x={0} y={0} width={W} height={(HH / 2) * Math.min(1, lid * 1.02)} fill="#000" />
        <rect x={0} y={HH - (HH / 2) * Math.min(1, lid * 1.02)} width={W} height={(HH / 2) * Math.min(1, lid * 1.02)} fill="#000" />
      </>}
      {t > C.black && t < C.openA && <rect width={W} height={HH} fill="#000" />}
    </svg>
  );
};

export const ColumnP7Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P7_FPS;
  const blur = awake2(t) ? 5 * (1 - smooth(t, C.openA, C.openB)) : 7 * smooth(t, C.coverA + 0.5, C.black);
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: `saturate(1.05) contrast(1.04) blur(${blur.toFixed(2)}px)` }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig7 t={t} />
            <hemisphereLight args={["#9fb0b0", "#2a2f30", 0.6]} />
            <Cell t={t + 100} conc={conc} toon num={awake2(t) ? "171" : "48"} />
            <World t={t} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Overlay t={t} />
    </AbsoluteFill>
  );
};
