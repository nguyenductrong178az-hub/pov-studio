// The Column · Phần 8 "ÁNH SÁNG DƯỚI ĐÁY" (H8.01–H8.10, 26 s) — phong cách A. Tầng 171. TÔI: "Them?", bò tới mép lỗ, bật đèn pin rọi xuống:
// một đốm sáng → hai đốm (mắt) → hàng chục cặp mắt trên mọi vách. Abel ngoái nhìn: "Turn it off. TURN IT OFF!". Công tắc kẹt, đập đèn xuống sàn → tối.
// Im lặng, thở, TÔI thì thầm "Abel... is it gone?". Tiếng cào ngay dưới mép. Đèn pin vỡ chớp đỏ: một bàn tay gầy bám lên mép lỗ. Đen. Thẻ câu hỏi.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, VFOV, smooth } from "./Cell";
import { ABEL, F, HH, Part, ToonMan, W, kf, sec, useConc } from "./Toon";
import { FlashHand } from "./Part2";
import { G } from "../../character/materials";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const v3 = (a: V3) => new THREE.Vector3(...a);
const mixP = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export const P8_FPS = 30;
// scripts/column_p8_assets.py đọc khối này bằng regex (JSON)
export const CTL8 = {
  "dur": 26.0,
  "line1": 0.3, "crawlA": 1.0, "crawlB": 2.6, "flashA": 2.2, "dot1": 3.2, "dot2": 5.0, "manyA": 6.6, "manyB": 8.4,
  "turnA": 8.5, "line2": 9.2, "stuckA": 12.0, "stuckB": 13.1, "quietA": 13.2, "smash": 14.2, "line3": 16.0,
  "scratch": 18.7, "redA": 19.8, "gripA": 20.0, "blackA": 21.8, "cardA": 22.2
};
const C = CTL8;
export const COLP8_DURATION_S = C.dur;
const HOLE = 1.15;
const ABEL_HIP: V3 = [-2.75, 0.15, -2.75];
const CAM_RIM: V3 = [1.05, 0.8, 0.35];
const CAM_BACK: V3 = [1.62, 0.72, 0.38];

// ---------------------------------------------------------------- máy quay
function camPos(t: number): V3 {
  const k = kf(t, [[0, 2.4, 0.6, 1.2], [C.crawlA, 2.4, 0.6, 1.2], [C.crawlB, ...CAM_RIM], [C.scratch, ...CAM_RIM], [C.scratch + 0.7, ...CAM_BACK], [40, ...CAM_BACK]]);
  return [k[0], k[1], k[2]];
}
const RIM_HAND: V3 = [HOLE + 0.04, 0.0, 0.3];
const camTarget = (t: number): V3 => {
  const ab: V3 = [-2.75, 0.65, -2.75];
  const keys: [number, V3][] = [
    [0, ab], [C.crawlA, ab], [C.flashA, [0.2, -4, 0.2]], [C.dot1, [-0.2, -6.5, 0.1]], [C.dot2 + 0.6, [-0.15, -6.5, 0.2]], [C.manyA + 0.5, [-0.1, -6.5, 0.45]],
    [C.turnA - 0.2, [-0.3, -6.5, -0.2]], [C.turnA + 0.5, ab], [C.stuckA - 0.4, ab], [C.stuckA, [0.6, -1.6, 0.5]], [C.smash + 0.4, [0.5, -2.0, 0.4]],
    [C.scratch - 0.3, [0.6, -1.8, 0.4]], [C.scratch + 0.8, [RIM_HAND[0] - 0.1, -0.15, RIM_HAND[2]]], [40, [RIM_HAND[0] - 0.1, -0.15, RIM_HAND[2]]],
  ];
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return mixP(a[1], b[1], smooth(t, a[0], b[0]));
};
const camAt8 = (t: number) => {
  const pos = camPos(t), tg = camTarget(t);
  const crawl = sec(t, C.crawlA, C.crawlB);
  const sm = Math.exp(-Math.max(0, t - C.smash) * 5) * (t > C.smash ? 1 : 0) * 0.025;
  const panic = sec(t, C.manyA, C.smash) * 0.004 + sec(t, C.gripA, C.blackA) * 0.006;
  const p: V3 = [pos[0] + Math.sin(t * 43) * (sm + panic), pos[1] + Math.sin(t * 1.4) * 0.006 + Math.abs(Math.sin(t * 6)) * 0.03 * crawl + Math.sin(t * 51) * sm, pos[2] + Math.sin(t * 37) * panic];
  const f = new THREE.Vector3(tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]).normalize();
  const yaw = (Math.atan2(-f.x, -f.z) * 180) / Math.PI + Math.sin(t * 3) * 2 * crawl;
  const pitch = (Math.asin(f.y) * 180) / Math.PI;
  const roll = Math.sin(t * 6) * 2 * crawl + Math.sin(t * 29) * 40 * sm;
  return { pos: p, yaw, pitch, roll };
};
const camM8 = (t: number) => {
  const c = camAt8(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(v3(c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const Rig8: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace; gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.06); scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt8(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos); cam.rotation.order = "YXZ"; cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- đèn pin
const redAt = (t: number) => (t > C.redA && t < C.blackA ? ((Math.floor((t - C.redA) * 9) % 5 === 3) ? 0.35 : 1) * (0.85 + 0.15 * Math.sin(t * 60)) : 0);
const flashOn = (t: number) => (t > C.flashA + 0.35 && t < C.smash ? 1 : 0);
const flashScreen = (t: number) => {
  // tay phải: giơ lên 2,2 → giữ ngang mép dưới (raw y ≤ 820) → kéo gần khi bấm công tắc kẹt → đập xuống sàn ra ngoài khung
  const up = smooth(t, C.flashA - 0.1, C.flashA + 0.4);
  const stuck = smooth(t, C.stuckA - 0.3, C.stuckA + 0.2);
  const down = smooth(t, C.smash - 0.45, C.smash);
  const x = lerp(1300, 1150, stuck), y = lerp(lerp(1320, 730, up), 690, stuck) + 700 * down, d = lerp(0.46, 0.4, stuck) + 0.1 * down;
  return { x, y, d, show: up > 0.01 && t < C.smash + 0.05 };
};
const pressAt = (t: number) => {
  if (t < C.stuckA || t > C.stuckB + 0.3) return 0;
  const u = (t - C.stuckA) * 3.2; return Math.max(0, Math.sin(u * Math.PI)) ** 2;
};

// ---------------------------------------------------------------- mắt trong lòng hố
type Eye = { p: V3; a: number; s: number };
const EYES: Eye[] = (() => {
  const out: Eye[] = [];
  let r = 17;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  out.push({ p: [-HOLE + 0.08, -19, 0.05], a: C.dot1, s: 1 });
  for (let i = 0; i < 52; i++) {
    const wall = i % 4; const u = (rnd() * 2 - 1) * 0.9; const y = -3.5 - rnd() * 19;
    const p: V3 = wall === 0 ? [-HOLE + 0.08, y, u] : wall === 1 ? [u, y, -HOLE + 0.08] : wall === 2 ? [u, y, HOLE - 0.08] : [HOLE - 0.08, y, u];
    out.push({ p, a: C.manyA + rnd() * (C.manyB - C.manyA), s: 0.8 + rnd() * 0.5 });
  }
  return out;
})();
const eyeRise = (t: number) => 0.25 * Math.max(0, t - C.dot1);

// ---------------------------------------------------------------- bàn tay gầy bám mép lỗ
const ClawHand: React.FC<{ t: number }> = ({ t }) => {
  const g = smooth(t, C.gripA, C.gripA + 0.5);
  if (g < 0.01) return null;
  const skin = "#8d9a90";
  const curl = 0.5 + 0.35 * smooth(t, C.gripA + 0.6, C.gripA + 1.2);
  const [hx, , hz] = RIM_HAND;
  // cổ tay từ trong lòng hố trườn lên, cách vách 0,03 m; lòng bàn tay úp trên sàn ngay mép
  const rise = lerp(-0.6, 0, g);
  return (
    <group position={[hx - 0.04, rise, hz]} scale={1.7}>
      <Part g={G.capsule(0.032, 0.6)} c={skin} p={[-0.1, -0.38, 0]} r={[0, 0, 0.06]} ow={0.006} />
      <Part g={G.box(0.11, 0.035, 0.1)} c={skin} p={[-0.06, 0.02, 0]} r={[0, 0, -0.15]} ow={0.006} />
      {[-0.036, -0.012, 0.012, 0.036].map((z, i) => {
        const L = 0.13 + (i === 1 || i === 2 ? 0.02 : 0);
        return (
          <group key={i} position={[0.0, 0.03, z]} rotation={[0, 0, -0.05]}>
            <Part g={G.capsule(0.0095, L)} c={skin} p={[L / 2, 0, 0]} r={[0, 0, Math.PI / 2]} ow={0.004} />
            <group position={[L, 0, 0]} rotation={[0, 0, -curl]}>
              <Part g={G.capsule(0.008, 0.07)} c={skin} p={[0.035, 0, 0]} r={[0, 0, Math.PI / 2]} ow={0.004} />
              <Part g={G.cylT(0.0005, 0.007, 0.03)} c="#1e2220" p={[0.08, -0.004, 0]} r={[0, 0, -Math.PI / 2 - 0.5]} ow={0} />
            </group>
          </group>
        );
      })}
      <Part g={G.capsule(0.01, 0.08)} c={skin} p={[-0.02, 0.025, 0.065]} r={[0.9, 0, Math.PI / 2]} ow={0.004} />
    </group>
  );
};

// ---------------------------------------------------------------- cảnh 3D
const World: React.FC<{ t: number }> = ({ t }) => {
  const { q, m } = camM8(t);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const shout = t > C.line2 + 0.1 && t < C.line2 + 2.4 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 14)) : 0;
  const shiver = Math.sin(t * 31) * 0.03;
  const look = smooth(t, C.turnA, C.turnA + 0.5) * (1 - smooth(t, C.smash + 0.5, C.smash + 1.5));
  const abel = {
    lean: 0.55 - 0.15 * look, twist: shiver + 0.35 * look, hx: 0.3 - 0.2 * look, hy: 1.2 * look, hz: 0,
    aR: [-1.1 + shiver, -0.35, -1.2], aL: [-1.1 - shiver, 0.35, -1.2], lR: [-1.5, -0.1, 2.0, 0], lL: [-1.5, 0.1, 2.0, 0],
    mouth: shout, blink: look > 0.5 ? 1 : (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1, eye: [0, -0.2], brows: 1, knife: 0,
  };
  // Abel quay lưng về phía lỗ (mặt hướng Tây-Nam), ngoái đầu qua vai phải nhìn TÔI
  const ry = Math.atan2(-3.25, 4.3);
  const fs = flashScreen(t);
  return <>
    <ToonMan look={ABEL} pose={abel as any} hip={ABEL_HIP} ry={ry} />
    {fs.show && <FlashHand pos={toW(scr(fs.x, fs.y, fs.d))} q={q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, -0.12, 0)))} press={pressAt(t)} on={flashOn(t)} />}
    <ClawHand t={t} />
    {redAt(t) > 0 && <pointLight color="#ff4a2e" intensity={12 * redAt(t)} distance={4} decay={1.6} position={[1.75, 0.08, 0.75]} />}
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m } = camM8(t);
  const inv = m.clone().invert();
  const pr = (p: V3) => { const v = v3(p).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (F * v.x) / d, y: HH / 2 - (F * v.y) / d, d }; };
  const on = flashOn(t);
  // miệng lỗ trên màn hình (để mắt chỉ hiện trong lòng hố)
  const rim = ([[-HOLE, -HOLE], [HOLE, -HOLE], [HOLE, HOLE], [-HOLE, HOLE]] as [number, number][]).map(([x, z]) => pr([x, 0, z]));
  const rimOk = rim.every((s) => s.d > 0.05);
  const inside = (x: number, y: number) => {
    let c = false;
    for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
      const a = rim[i], b = rim[j];
      if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  };
  const eyes: React.ReactNode[] = [];
  if (on && rimOk) EYES.forEach((e, i) => {
    const vis = smooth(t, e.a, e.a + 0.4);
    if (vis < 0.01) return;
    const wallN: V3 = Math.abs(e.p[0]) > Math.abs(e.p[2]) ? [Math.sign(e.p[0]), 0, 0] : [0, 0, Math.sign(e.p[2])];
    const side: V3 = [wallN[2], 0, -wallN[0]];
    const y = e.p[1] + eyeRise(t) * e.s;
    const blink = (t * 0.7 + i * 0.37) % 2.9 < 0.1 ? 0.15 : 1;
    const pair = i === 0 ? smooth(t, C.dot2 - 0.3, C.dot2 + 0.2) : 1;
    [-1, 1].forEach((sgn) => {
      if (sgn === -1 && pair < 0.01) return;
      const off = 0.07 * (i === 0 ? pair : 1);
      const s = pr([e.p[0] + side[0] * off * sgn, y, e.p[2] + side[2] * off * sgn]);
      if (s.d < 0.2 || !inside(s.x, s.y)) return;
      const r = Math.max(3.5, (F * 0.04 * e.s) / s.d);
      eyes.push(<g key={`${i}${sgn}`} opacity={vis * (sgn === -1 ? pair : 1)}>
        <ellipse cx={s.x} cy={s.y} rx={r * 3.2} ry={r * 2.4} fill="url(#eg8)" />
        <ellipse cx={s.x} cy={s.y} rx={r} ry={r * 0.75 * blink} fill="#f4ffc0" />
      </g>);
    });
  });
  const hole = rimOk ? rim.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(" ") : "";
  // chùm đèn: từ mặt kính đèn trong tay tới điểm sáng trong lòng hố
  const fs = flashScreen(t);
  const lens = { x: fs.x - 110, y: fs.y - 150 };
  const spotW: V3 = [-0.2, -7, 0.15];
  const sp = pr(spotW);
  const spot = sp.d > 0.1 ? sp : { x: W / 2, y: HH / 2 };
  const dark = t > C.smash && t < C.redA ? 1 : 0;
  // đèn pin vỡ chớp đỏ dưới sàn
  const redOn = redAt(t);
  const black = t >= C.blackA ? 1 : 0;
  const card = 0;
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <radialGradient id="vig8" cx="50%" cy="50%" r="75%"><stop offset="45%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="1" /></radialGradient>
        <radialGradient id="eg8" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#e6ff8a" stopOpacity="0.85" /><stop offset="100%" stopColor="#e6ff8a" stopOpacity="0" /></radialGradient>
        <radialGradient id="sp8" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff2c8" stopOpacity="0.55" /><stop offset="100%" stopColor="#fff2c8" stopOpacity="0" /></radialGradient>
        <linearGradient id="cone8" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stopColor="#fff2c8" stopOpacity="0.4" /><stop offset="100%" stopColor="#fff2c8" stopOpacity="0.05" /></linearGradient>
        <radialGradient id="red8" cx="70%" cy="100%" r="90%"><stop offset="0%" stopColor="#ff3b22" stopOpacity="0.55" /><stop offset="60%" stopColor="#7a0f08" stopOpacity="0.25" /><stop offset="100%" stopColor="#000" stopOpacity="0" /></radialGradient>
        <filter id="b8"><feGaussianBlur stdDeviation="10" /></filter>
      </defs>
      {/* phòng tầng 171 tối hơn tầng 48; lòng hố tối đen */}
      <rect width={W} height={HH} fill="#04070a" opacity={0.42} />
      {hole && <polygon points={hole} fill="#020304" opacity={0.82} />}
      {on > 0 && <g style={{ mixBlendMode: "screen" }}>
        <polygon points={`${lens.x - 30},${lens.y} ${lens.x + 30},${lens.y} ${spot.x + 130},${spot.y} ${spot.x - 130},${spot.y}`} fill="url(#cone8)" filter="url(#b8)" opacity={0.6} />
        <ellipse cx={spot.x} cy={spot.y} rx={300} ry={240} fill="url(#sp8)" />
      </g>}
      {eyes}
      {dark > 0 && <rect width={W} height={HH} fill="#000" opacity={0.93} />}
      {redOn > 0 && <>
        <rect width={W} height={HH} fill="#000" opacity={0.5 - 0.3 * redOn} />
        <rect width={W} height={HH} fill="#ff2a14" opacity={0.42 * redOn} style={{ mixBlendMode: "multiply" }} />
        <rect width={W} height={HH} fill="url(#red8)" opacity={redOn} style={{ mixBlendMode: "screen" }} />
      </>}
      <rect width={W} height={HH} fill="url(#vig8)" opacity={0.6} />
      {black > 0 && <rect width={W} height={HH} fill="#000" />}
      {card > 0 && <g opacity={card} fontFamily="DejaVu Sans" textAnchor="middle" fill="#ffffff">
        <text x={W / 2} y={HH / 2 - 120} fontSize={64} fontWeight="bold">Would you ride the platform down…</text>
        <text x={W / 2} y={HH / 2 - 30} fontSize={64} fontWeight="bold">or stay?</text>
        <text x={W / 2} y={HH / 2 + 90} fontSize={40} fill="#e8c46a">A · Ride it down and see what&apos;s below</text>
        <text x={W / 2} y={HH / 2 + 150} fontSize={40} fill="#9fc6e6">B · Stay on 171 and survive the month</text>
        <text x={W / 2} y={HH / 2 + 250} fontSize={34} fill="#cfcfcf">What would you do?</text>
      </g>}
    </svg>
  );
};

export const ColumnP8Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / P8_FPS;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) contrast(1.04)" }}>
        {conc && t < C.blackA && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <Rig8 t={t} />
            <hemisphereLight args={["#9fb0b0", "#2a2f30", 0.5]} />
            <Cell t={t + 100} conc={conc} toon num="171" />
            <World t={t} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Overlay t={t} />
    </AbsoluteFill>
  );
};

// Thẻ câu hỏi cuối: render riêng thành ảnh, ghép SAU fisheye (không bị cong chữ)
export const ColumnP8Card: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`}><g fontFamily="DejaVu Sans" textAnchor="middle" fill="#ffffff">
      <text x={W / 2} y={HH / 2 - 120} fontSize={64} fontWeight="bold">Would you ride the platform down…</text>
      <text x={W / 2} y={HH / 2 - 30} fontSize={64} fontWeight="bold">or stay?</text>
      <text x={W / 2} y={HH / 2 + 90} fontSize={40} fill="#e8c46a">A · Ride it down and see what&apos;s below</text>
      <text x={W / 2} y={HH / 2 + 150} fontSize={40} fill="#9fc6e6">B · Stay on 171 and survive the month</text>
      <text x={W / 2} y={HH / 2 + 250} fontSize={34} fill="#cfcfcf">What would you do?</text>
    </g></svg>
  </AbsoluteFill>
);
