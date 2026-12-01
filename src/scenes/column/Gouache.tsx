// The Column · Phần 1 — hướng D „Gouache-Noir“ (chủ kênh chốt 01.12.2026): phòng bê tông 3D + puppet 2D (ABEL, hai người ngó ra, hai tay TÔI, đèn pin)
// Puppet 2D chiếu bằng CÙNG máy quay với phòng; kích thước theo khoảng cách (px = tiêu cự × chiều cao thật / khoảng cách).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ColumnP1Raw } from "./Cell";
import { CTL as C, COL_FPS, CameraRig, Cell, VFOV, camAt, loadTex, smooth, type Assets } from "./Cell";
import { Cap, Defs, Man, NS, mul, type Pose, type Variant } from "../../stile2/Neu";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const S = NS.gouache;
const W = 1920, HH = 1080;
const UPM = 410; // Einheiten der Puppe pro Meter (Hüfte→Fuß 375 Einheiten ≈ 0,92 m)

// ------------------------------------------------------------ Projektion
const useProj = (t: number) => useMemo(() => {
  const c = camAt(t);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...c.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ")), new THREE.Vector3(1, 1, 1));
  const inv = m.clone().invert();
  const f = (HH / 2) / Math.tan(deg(VFOV / 2));
  return { c, f, p: (q: V3) => { const v = new THREE.Vector3(...q).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (f * v.x) / d, y: HH / 2 - (f * v.y) / d, d }; } };
}, [t]);

const kf = (t: number, k: number[][]) => { // [t, v...] → Interpolation (smoothstep)
  if (t <= k[0][0]) return k[0].slice(1);
  for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const a = k[i], b = k[i + 1], u = smooth(t, a[0], b[0]); return a.slice(1).map((v, j) => lerp(v, b[j + 1], u)); }
  return k[k.length - 1].slice(1);
};
const talk = (t: number, a: number, b: number) => (t > a && t < b ? 0.35 + 0.65 * Math.abs(Math.sin(t * 15.5 + Math.sin(t * 5))) : 0);

// ------------------------------------------------------------ Hände (Bildschirm-Raum)
const Hand: React.FC<{ x: number; y: number; ang: number; curl: number; flip?: boolean; light?: number; hold?: boolean }> = ({ x, y, ang, curl, flip, light = 0, hold }) => {
  const sk = S.skin;
  const fan = [-24, -8, 8, 22];
  const fl = 78 * (1 - curl * 0.55);
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${flip ? -1 : 1} 1)`}>
      <Cap a={[0, 0]} b={[0, 900]} w={104} c={mul(S.shirt, 1.0)} s={S} k={0} />
      <Cap a={[0, 0]} b={[0, 360]} w={96} c={sk} s={S} k={0} />
      <rect x={-52} y={-118} width={104} height={124} rx={44} fill={sk} />
      <rect x={4} y={-118} width={48} height={124} rx={24} fill={mul(sk, 0.72)} filter="url(#blur)" />
      {fan.map((a, i) => (
        <g key={i} transform={`translate(${-36 + i * 24} ${-100}) rotate(${a * (1 - curl * 0.5)})`}>
          <Cap a={[0, 0]} b={[0, -fl * (i === 1 || i === 2 ? 1.1 : 0.95)]} w={22} c={sk} s={S} k={0} />
        </g>
      ))}
      <g transform="translate(-52 -50) rotate(-58)"><Cap a={[0, 0]} b={[0, -58 * (1 - curl * 0.35)]} w={26} c={sk} s={S} k={0} /></g>
      {hold && (
        <g transform="translate(0 -20) scale(0.6)">
          <rect x={-58} y={-210} width={116} height={250} rx={34} fill="#232628" />
          <rect x={8} y={-210} width={50} height={250} rx={24} fill="#15181a" filter="url(#blur)" />
          <rect x={-72} y={-290} width={144} height={92} rx={26} fill="#2c3033" />
          <ellipse cx={0} cy={-292} rx={62} ry={22} fill={light > 0 ? "#fff6d2" : "#3a3f42"} />
          {light > 0 && <ellipse cx={0} cy={-300} rx={110} ry={70} fill="url(#cone)" style={{ mixBlendMode: "screen" }} />}
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------ Szene
const FlashBeam: React.FC<{ t: number }> = ({ t }) => {
  const { scene } = useThree();
  const light = useMemo(() => new THREE.SpotLight("#f4efd8", 0, 60, deg(26), 0.9, 1.4), []);
  useLayoutEffect(() => { scene.add(light.target); return () => { scene.remove(light.target); }; }, [scene, light]);
  const { pos, yaw, pitch } = camAt(t);
  const on = t >= C.click;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(pitch), deg(yaw), 0, "YXZ"));
  const off = new THREE.Vector3(0.22, -0.22, -0.3).applyQuaternion(q);
  light.position.set(pos[0] + off.x, pos[1] + off.y, pos[2] + off.z);
  const tgt = t < C.lookA + 1.2 ? new THREE.Vector3(-1.0, 0.95, 3.2) : new THREE.Vector3(0.15, 3.5, -0.9);
  const k = smooth(t, C.lookA, C.lookA + 1.6);
  light.target.position.copy(new THREE.Vector3(-1.0, 0.95, 3.2).lerp(new THREE.Vector3(0.15, 3.5, -0.9), k)); void tgt;
  light.target.updateMatrixWorld();
  light.intensity = on ? 38 * (t >= 19.9 && t < 19.97 ? 0.3 : 1) : 0;
  return <primitive object={light} />;
};

const ABEL_HIP: V3 = [-1.0, 0.54, 3.12];
const PEEK_A = { p: [0.45, 3.4, -1.0] as V3, v: "bald" as Variant, phase: 0.4, a: C.faceA, b: C.faceB };
const PEEK_B = { p: [-0.3, 3.4, -1.05] as V3, v: "long" as Variant, phase: 2.2, a: C.faceA + 0.6, b: C.faceB - 0.2 };

const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const P = useProj(t);
  const { p, f } = P;
  const sec = (a: number, b: number) => smooth(t, a, a + 0.5) * (1 - smooth(t, b, b + 0.4));
  // ---- ABEL
  const hipS = p(ABEL_HIP);
  const sc = f / hipS.d / UPM;
  const sharp = t > C.scrapeA && t < C.scrapeB;
  const stroke = Math.sin(((t - C.scrapeA) / C.stroke) * Math.PI * 2);
  const knifeUp = smooth(t, C.kniveA, C.kniveB);
  const speak = Math.max(talk(t, 10.8, 12.5), talk(t, 16.5, 19.6));
  const breath = Math.sin(t * 1.6) * 3;
  const aR: [number, number] = [lerp(18 + (sharp ? stroke * 7 : 0), 152, knifeUp), lerp(96 + (sharp ? stroke * 14 : 0), 16, knifeUp)];
  const aL: [number, number] = [lerp(22, sharp ? 40 : 22, sharp ? 1 : 0), 70];
  const headTurn = 8 * Math.sin(t * 0.7) + (t > 10.4 ? 10 * smooth(t, 10.4, 11) : 0) - (t > 19.6 ? 16 * smooth(t, 19.6, 20.6) : 0);
  const sitPose: Pose = { lean: 176 + Math.sin(t * 1.1) * 1.2, head: headTurn, aL, aR, lL: [84, -84], lR: [96, -92], knife: true, kRot: lerp(-20, 168, knifeUp) };
  // ---- Nebenfiguren (stehen am Lochrand im Obergeschoss; nur durch die Öffnung sichtbar)
  const peekEl = [PEEK_A, PEEK_B].map((pk, i) => {
    const vis = sec(pk.a, pk.b);
    if (vis < 0.01 || t < 18) return null;
    const hip: V3 = [pk.p[0], pk.p[1] + 0.92, pk.p[2]];
    const hs = p(hip);
    if (!(hs.d > 0.2)) return null;
    const s2 = f / hs.d / UPM;
    const sway = Math.sin(t * 1.3 + pk.phase);
    const look = Math.sin(t * 0.9 + pk.phase * 2);
    const pose: Pose = { lean: 168 + sway * 3, head: 22 * look, aL: [-18 + sway * 6, -10], aR: [20 - sway * 5, 12], lL: [-4, 0], lR: [4, 0] };
    const slide = (1 - vis) * 260;
    const sk = i === 0 ? { ...S, skin: "#a98265", hair: "#2a221d", shirt: "#4d5a52" } : { ...S, skin: "#c29a7e", hair: "#241b17", shirt: "#7a5a3a" };
    return <g key={i} transform={`translate(${hs.x + (i === 0 ? slide : -slide)} ${hs.y}) scale(${s2})`}><Man s={sk} pose={pose} v={pk.v} mouth={0} /></g>;
  });
  // Öffnung (Loch in Decke y=3.0 und Boden y=3.4) als Clip
  const quad = (y: number, h = 0.8) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, z]) => p([x, y, z]));
  const qd = (pts: { x: number; y: number }[]) => "M" + pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join("L") + "Z";
  const showPeek = t > 18;
  // ---- Hände
  const brea = Math.sin(t * 1.5) * 4, trem = Math.sin(t * 9) * 1.2;
  const Tt = p([0.64, 0.035, 0.93]);
  const reachK = smooth(t, C.reachA, C.slip) * (1 - smooth(t, C.slip + 0.3, C.slip + 0.9));
  const slipK = smooth(t, C.slip, C.slip + 0.3) * (1 - smooth(t, C.slip + 0.3, C.slip + 0.9));
  const [rx0, ry0, ra0, rc0] = kf(t, [[0, 1500, 870, -18, 0.6], [2.0, 1500, 870, -18, 0.6], [4.1, 1560, 990, -14, 0.5], [4.9, 1450, 1110, -10, 0.5], [5.9, 1380, 1130, -10, 0.5], [12.2, 1380, 1130, -10, 0.5], [13.3, 1400, 830, -34, 0.9], [17.9, 1400, 840, -34, 0.9], [19.6, 1260, 690, -26, 0.9], [23.8, 1260, 700, -26, 0.9]]);
  const rx = lerp(rx0, Tt.x + 40, reachK) + slipK * 150, ry = lerp(ry0, Tt.y + 150, reachK) + slipK * 80 + brea * (t < 4 ? 1 : 0.4) + trem * (t > 13 ? 1 : 0);
  const rc = lerp(rc0, 0.1, reachK), ra = lerp(ra0, -8, reachK) + slipK * 24;
  const gest = sec(6.3, 7.4);
  const [lx0, ly0, la0, lc0] = kf(t, [[0, 420, 880, 16, 0.6], [2.2, 420, 880, 16, 0.6], [3.0, 520, 830, 10, 0.8], [4.1, 520, 840, 10, 0.8], [4.9, 500, 1020, 10, 0.6], [5.9, 560, 1130, 8, 0.6], [12.2, 560, 1130, 8, 0.6], [13.3, 1150, 920, -22, 0.8], [17.9, 1150, 925, -22, 0.8], [19.6, 1090, 770, -20, 0.8], [23.8, 1090, 780, -20, 0.8]]);
  const lx = lerp(lx0, 640, gest * 0.5), ly = lerp(ly0, 880, gest) + brea * 0.5, la = lerp(la0, 14, gest), lc = lerp(lc0, 0.05, gest);
  const lightOn = t >= C.click ? 1 : 0;
  const fHand = t > 12.6;
  // Lichtkegel auf Ziel (Bildschirm)
  const tgtW: V3 = t < C.lookA + 1 ? [-1.0, 0.95, 3.2] : [0.15, 3.5, -0.9];
  const ts = p(tgtW);
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      <Defs s={S} />
      <defs>
        {showPeek && <clipPath id="ap1"><path d={qd(quad(3.0))} /></clipPath>}
        {showPeek && <clipPath id="ap2"><path d={qd(quad(3.4))} /></clipPath>}
      </defs>
      {/* ABEL (Puppe, Entfernung → Größe) */}
      {t > 5.2 && hipS.d > 0.6 && (
        <g filter="url(#rough)">
          <g transform={`translate(${hipS.x} ${hipS.y + breath * sc}) scale(${sc}) `}>
            {sharp && <rect x={-186} y={-8} width={120} height={26} rx={6} fill="#6f736d" transform="rotate(-8)" />}
            <Man s={S} pose={sitPose} mouth={speak} />
          </g>
        </g>
      )}
      {/* zwei Gesichter am Lochrand, nur durch die Öffnung sichtbar */}
      {showPeek && (
        <g clipPath="url(#ap1)"><g clipPath="url(#ap2)"><g filter="url(#rough)">{peekEl}</g></g></g>
      )}
      {/* Lichtkegel der Taschenlampe */}
      {lightOn > 0 && t > 5.2 && ts.d > 0.6 && <ellipse cx={ts.x} cy={ts.y} rx={300} ry={270} fill="url(#cone)" style={{ mixBlendMode: "screen" }} opacity={0.55 + 0.1 * Math.sin(t * 40)} />}
      {/* Hände */}
      <g filter="url(#rough)">
        <Hand x={lx} y={ly} ang={la} curl={lc} />
        <Hand x={rx} y={ry} ang={ra} curl={rc} flip hold={fHand} light={lightOn} />
      </g>
    </svg>
  );
};

const useConc = () => {
  const [o, setO] = useState<Assets["conc"] | null>(null);
  const [h] = useState(() => delayRender("conc", { timeoutInMilliseconds: 120000 }));
  useEffect(() => { Promise.all([loadTex("column/conc-wall.jpg", true), loadTex("column/conc-normal.jpg"), loadTex("column/conc-roughness.jpg")]).then(([map, normal, rough]) => { setO({ map, normal, rough }); continueRender(h); }); }, [h]);
  return o;
};

export const ColumnP1Gouache: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / COL_FPS;
  return (
    <AbsoluteFill style={{ background: "#0f1314" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <filter id="paintAll" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <AbsoluteFill style={{ filter: "url(#paintAll) saturate(0.78) contrast(1.06)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <CameraRig t={t} />
            <hemisphereLight args={["#6b7a72", "#0c0d0c", 0.35]} />
            <Cell t={t} conc={conc} />
            <FlashBeam t={t} />
          </ThreeCanvas>
        )}
        <Overlay t={t} />
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Defs s={S} />
        <rect width={1920} height={1080} fill="url(#vig)" opacity={0.6} />
        <rect width={1920} height={1080} filter="url(#grain)" opacity={0.28} style={{ mixBlendMode: "multiply" }} />
      </svg>
    </AbsoluteFill>
  );
};

// Nhân vật 3D (ABEL zombie, Look Around) + nhìn D: nét cọ, giảm bão hoà, vignette 60 %, hạt 28 %
export const ColumnP1Paint3D: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => (
  <AbsoluteFill style={{ background: "#0f1314" }}>
    <svg width={0} height={0} style={{ position: "absolute" }}>
      <defs>
        <filter id="paintAll" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <AbsoluteFill style={{ filter: "url(#paintAll) saturate(0.74) contrast(1.06) sepia(0.12)" }}>
      <ColumnP1Raw at={at} probe={probe} />
    </AbsoluteFill>
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Defs s={S} />
      <rect width={1920} height={1080} fill="url(#vig)" opacity={0.6} />
      <rect width={1920} height={1080} filter="url(#grain)" opacity={0.28} style={{ mixBlendMode: "multiply" }} />
    </svg>
  </AbsoluteFill>
);
