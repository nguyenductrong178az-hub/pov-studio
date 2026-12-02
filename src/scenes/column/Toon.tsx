// The Column · Phần 1 — hướng A "Hoạt hình có viền" (chủ kênh chọn 01.12.2026, theo video mẫu):
// nhân vật 3D hoạt hình: viền dày, 2 tông phẳng, đầu to mắt to, nhiều cử chỉ; phòng cũng có viền; tay TÔI có viền.
import { ThreeCanvas } from "@remotion/three";
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { CTL as C, COL_FPS, CameraRig, Cell, VFOV, camAt, lampI, loadTex, smooth, type Assets } from "./Cell";
import { makeToon, makeOutline, G } from "../../character/materials";
import { KANAL_STIL } from "../../stile/richtungen";
import { Defs, NS } from "../../stile2/Neu";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const W = 1920, HH = 1080;
const F = (HH / 2) / Math.tan(deg(VFOV / 2));

// ---------------------------------------------------------------- vật liệu (cache)
const TM = new Map<string, THREE.ShaderMaterial>();
const tmat = (c: string) => { let m = TM.get(c); if (!m) { m = makeToon(KANAL_STIL, c, true); TM.set(c, m); } return m; };
const OM = new Map<number, THREE.ShaderMaterial>();
const omat = (w: number) => { let m = OM.get(w); if (!m) { m = makeOutline(KANAL_STIL, "#000", w); OM.set(w, m); } return m; };
const BASIC = new Map<string, THREE.MeshBasicMaterial>();
const bmat = (c: string, k = 1) => { const key = c + k; let m = BASIC.get(key); if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false }); BASIC.set(key, m); } return m; };

// áo sọc tù nhân: sọc ngang quanh chi/thân (toạ độ cục bộ × tỉ lệ), 2 tông toon
const SM = new Map<string, THREE.ShaderMaterial>();
const smat = (c: string, st: string, sy: number) => {
  const key = `${c}|${st}|${sy.toFixed(3)}`; let m = SM.get(key); if (m) return m;
  m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(c) }, uS: { value: new THREE.Color(st) }, uK: { value: sy / 0.085 }, uL: { value: new THREE.Vector3(-0.5, 0.75, 0.8).normalize() } },
    vertexShader: `varying vec3 vN; varying float vY; void main(){ vY = position.y; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uC, uS, uL; uniform float uK; varying vec3 vN; varying float vY;
      void main(){ vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
        float f = fract(vY * uK); float s = smoothstep(0.46, 0.5, f) - smoothstep(0.96, 1.0, f);
        vec3 col = mix(uC, uS, s);
        float h = dot(N, normalize(uL)) * 0.5 + 0.5; col = mix(col * vec3(0.82,0.72,0.74), col, smoothstep(0.46, 0.5, h));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  SM.set(key, m); return m;
};
const Part: React.FC<{ g: THREE.BufferGeometry; c: string; p?: V3; r?: V3; s?: V3; ow?: number; st?: string; children?: React.ReactNode }> = ({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], ow = 0.014, st, children }) => (
  <group position={p} rotation={r}>
    <mesh geometry={g} material={st ? smat(c, st, s[1]) : tmat(c)} scale={s} />
    {ow > 0 && <mesh geometry={g} material={omat(ow)} scale={s} />}
    {children}
  </group>
);
const Blob: React.FC<{ c: string; p?: V3; s: V3; r?: V3; ow?: number }> = ({ c, p, s, r, ow }) => <Part g={G.sphere(1)} c={c} p={p} s={s} r={r} ow={ow} />;

// ---------------------------------------------------------------- nhân vật hoạt hình
export type Look = { stripe?: string; skin: string; hair: string; hairStyle: "tousled" | "bald" | "long"; beard?: string; shirt: string; pants: string; shoe: string; iris: string; eye: number; brow: number };
export type Pose = {
  lean: number; twist: number; hx: number; hy: number; hz: number;
  aR: V3; aL: V3; lR: number[]; lL: number[]; fingers: number; // [vai x, vai z, khuỷu x] / [đùi x, đùi z, gối x]
  mouth: number; blink: number; eye: [number, number]; brows: number; knife: number; stone: boolean; kRot: number;
};
export const P0: Pose = { lean: 0, twist: 0, hx: 0, hy: 0, hz: 0, aR: [0, -0.1, -0.1], aL: [0, 0.1, -0.1], lR: [0, 0, 0], lL: [0, 0, 0], fingers: 0, mouth: 0, blink: 1, eye: [0, 0], brows: 0, knife: 0, stone: false, kRot: 0 };

const HIP = 0.87;
const Arm: React.FC<{ a: V3; side: 1 | -1; look: Look; knife?: number; stone?: boolean; kRot?: number; fingers?: number }> = ({ a, side, look, knife = 0, stone, kRot = 0, fingers = 0 }) => (
  <group position={[side * 0.19, 0.46, 0]} rotation={[a[0], 0, a[1]]}>
    <Blob c={look.shirt} s={[0.07, 0.07, 0.07]} />
    <Part g={G.capsule(0.052, 0.17)} c={look.shirt} st={look.stripe} p={[0, -0.15, 0]} />
    <group position={[0, -0.3, 0]} rotation={[a[2], 0, 0]}>
      <Blob c={look.shirt} s={[0.055, 0.055, 0.055]} />
      <Part g={G.capsule(0.045, 0.16)} c={look.skin} p={[0, -0.14, 0]} />
      <group position={[0, -0.29, 0]}>
        <Blob c={look.skin} s={[0.062, 0.07, 0.05]} />
        <Blob c={look.skin} p={[-side * 0.055, 0.015, 0.025]} s={[0.025, 0.04, 0.025]} r={[0, 0, side * 0.6]} />
        {knife > 0 && (
          <group rotation={[kRot, 0, 0]}>
            <Part g={G.capsule(0.017, 0.07)} c="#4a2f22" p={[0, 0.0, 0]} />
            <Part g={G.box(0.012, 0.24, 0.05)} c="#c9d2d6" p={[0, -0.19, 0]} ow={0.01} />
          </group>
        )}
        {Array.from({ length: fingers }, (_, i) => <Part key={i} g={G.capsule(0.013, 0.06)} c={look.skin} p={[(i - (fingers - 1) / 2) * 0.03, -0.08, 0]} ow={0.006} />)}
        {stone && <Part g={G.box(0.07, 0.04, 0.2)} c="#7e7a72" p={[0, -0.04, 0.09]} ow={0.01} />}
      </group>
    </group>
  </group>
);

const Leg: React.FC<{ a: number[]; side: 1 | -1; look: Look }> = ({ a, side, look }) => (
  <group position={[side * 0.1, 0, 0]} rotation={[a[0], 0, a[1]]}>
    <Part g={G.capsule(0.075, 0.26)} c={look.pants} st={look.stripe} p={[0, -0.2, 0]} />
    <group position={[0, -0.4, 0]} rotation={[a[2], 0, 0]}>
      <Part g={G.capsule(0.065, 0.26)} c={look.pants} st={look.stripe} p={[0, -0.2, 0]} />
      <group position={[0, -0.4, 0]} rotation={[a[3] ?? 0, 0, 0]}><Part g={G.box(0.12, 0.08, 0.24)} c={look.shoe} p={[0, -0.04, 0.05]} /></group>
    </group>
  </group>
);

export const ToonMan: React.FC<{ look: Look; pose: Partial<Pose>; hip: V3; ry: number; sc?: number; body?: boolean }> = ({ look, pose, hip, ry, sc = 0.92, body }) => {
  const p = { ...P0, ...pose };
  const eyeW = 0.07 * look.eye, eyeH = 0.088 * look.eye;
  const e = (sx: 1 | -1) => (
    <group position={[sx * 0.088, 0.03, 0.166]}>
      <Blob c="#fbfaf4" s={[eyeW, eyeH * p.blink, 0.035]} ow={0.006} />
      <group position={[p.eye[0] * 0.025, p.eye[1] * 0.025, 0.025]}>
        <Blob c={look.iris} s={[eyeW * 0.62, eyeH * 0.66 * p.blink, 0.02]} ow={0} />
        <Blob c="#14100d" p={[0, 0, 0.012]} s={[eyeW * 0.32, eyeH * 0.34 * p.blink, 0.012]} ow={0} />
      </group>
      <mesh position={[eyeW * 0.22, eyeH * 0.3, 0.052]} material={bmat("#ffffff")}><sphereGeometry args={[0.009, 8, 6]} /></mesh>
      <Part g={G.box(0.085, 0.017, 0.012)} c={look.hair === "#000" ? "#222" : look.hair} p={[sx * 0.004, 0.105 + p.brows * 0.02 + look.brow * 0.01, 0.01]} r={[0, 0, sx * (0.22 * (1 - 2 * Math.max(0, p.brows)) * look.brow - p.brows * 0.2)]} ow={0.004} />
    </group>
  );
  return (
    <group position={[hip[0], hip[1] - HIP * sc, hip[2]]} rotation={[0, ry, 0]} scale={sc}>
      <group position={[0, HIP, 0]}>
        {!body && <Blob c={look.pants} s={[0.17, 0.1, 0.12]} />}
        <Leg a={p.lR} side={-1} look={look} />
        <Leg a={p.lL} side={1} look={look} />
        <group rotation={[p.lean, p.twist, 0]}>
          {!body && <Part g={G.capsule(0.15, 0.2)} c={look.shirt} st={look.stripe} p={[0, 0.27, 0]} s={[1.02, 1, 0.82]} />}
          {!body && <Arm a={p.aR} side={-1} look={look} knife={p.knife} kRot={p.kRot} fingers={p.fingers} />}
          {!body && <Arm a={p.aL} side={1} look={look} stone={p.stone} />}
          {!body && <Part g={G.capsule(0.04, 0.04)} c={look.skin} p={[0, 0.55, 0]} />}
          {!body && <group position={[0, 0.6, 0]} rotation={[p.hx, p.hy, p.hz]}>
            <group position={[0, 0.2, 0]}>
              <Blob c={look.skin} s={[0.2, 0.2, 0.19]} ow={0.017} />
              {e(1)}{e(-1)}
              <Blob c={look.skin} p={[0, -0.02, 0.19]} s={[0.032, 0.028, 0.03]} ow={0.008} />
              <Blob c={look.skin} p={[-0.198, 0, 0]} s={[0.03, 0.05, 0.03]} ow={0.008} />
              <Blob c={look.skin} p={[0.198, 0, 0]} s={[0.03, 0.05, 0.03]} ow={0.008} />
              {look.beard && <Blob c={look.beard} p={[0, -0.115, 0.04]} s={[0.17, 0.115, 0.15]} ow={0.012} />}
              <Blob c="#3a1512" p={[0, -0.095, look.beard ? 0.19 : 0.172]} s={[0.05 + p.mouth * 0.01, 0.01 + 0.05 * p.mouth, 0.02]} ow={0.006} />
              {look.hairStyle !== "bald" && <Part g={G.cap(1, 1.8)} c={look.hair} p={[0, 0.02, -0.01]} r={[-1.05, 0, 0]} s={[0.225, 0.225, 0.225]} ow={0.015} />}
              {look.hairStyle === "tousled" && [[-0.1, 0.19, 0.04, 0.3], [0.02, 0.22, 0.0, -0.1], [0.12, 0.17, 0.05, -0.5], [-0.02, 0.2, -0.1, 0.1]].map(([x, y, z, rz], i) => (
                <Part key={i} g={G.cone(0.05, 0.14)} c={look.hair} p={[x, y, z]} r={[0, 0, rz]} ow={0.01} />
              ))}
              {look.hairStyle === "long" && <>
                <Part g={G.capsule(0.12, 0.3)} c={look.hair} p={[0, -0.12, -0.1]} s={[1.2, 1, 0.7]} ow={0.015} />
                <Part g={G.capsule(0.04, 0.18)} c={look.hair} p={[-0.2, -0.05, 0.02]} ow={0.01} />
                <Part g={G.capsule(0.04, 0.18)} c={look.hair} p={[0.2, -0.05, 0.02]} ow={0.01} />
              </>}
            </group>
          </group>}
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- tay TÔI (3D có viền)
export const HIPJ = HIP;
const SLEEVE_L = "#5f8a58", SLEEVE_R = "#c26a3d", SKIN_ME = "#e0a883";
export const ToonHand: React.FC<{ pos: THREE.Vector3; q: THREE.Quaternion; curl: number; side: 1 | -1; hold?: boolean; sleeve?: number; fc?: number; g?: number }> = ({ pos, q, curl, side, hold, sleeve = 0.6, fc, g = 1.2 }) => {
  const fx = [-0.033, -0.011, 0.011, 0.033], fl = [0.058, 0.07, 0.066, 0.052];
  const cr = hold ? (fc ?? 1.25) : curl * 1.1;
  return (
    <group position={pos} quaternion={q}>
      <Part g={G.capsule(0.043, sleeve)} c="#e6e3d6" st="#1c1f22" p={[0, -0.12 - sleeve / 2 - 0.03, 0]} ow={0.007} />
      <Part g={G.capsule(0.032, 0.05)} c={SKIN_ME} p={[0, -0.075, 0]} ow={0.006} />
      <Blob c={SKIN_ME} s={[0.05, 0.062, 0.027]} ow={0.006} />
      {fx.map((x, i) => (
        <group key={i} position={[x, 0.052, 0]} rotation={[-cr * 0.7, 0, 0]}>
          <Part g={G.capsule(0.0125, fl[i] * 0.55)} c={SKIN_ME} p={[0, fl[i] * 0.35, 0]} ow={0.005} />
          <group position={[0, fl[i] * 0.7, 0]} rotation={[-cr * 0.9, 0, 0]}><Part g={G.capsule(0.011, fl[i] * 0.45)} c={SKIN_ME} p={[0, fl[i] * 0.3, 0]} ow={0.005} /></group>
        </group>
      ))}
      <group position={[side * 0.052, -0.005, 0.002]} rotation={[-cr * 0.4, 0, -side * (0.7 - cr * 0.2)]}>
        <Part g={G.capsule(0.014, 0.05)} c={SKIN_ME} p={[0, 0.04, 0]} ow={0.005} />
      </group>
      {hold && (
        // power grip: thân đèn nằm NGANG lòng bàn tay (vuông góc cẳng tay, hơi chếch), bốn ngón bọc quanh, đầu đèn nhô ra khỏi ngón cái
        <group position={[0, 0.0, -0.052]} rotation={[0, 0, -side * g]}>
          <Part g={G.capsule(0.021, 0.13)} c="#2c3033" p={[0, 0.04, 0]} ow={0.005} />
          <Part g={G.cylT(0.036, 0.021, 0.05)} c="#3b4146" p={[0, 0.145, 0]} ow={0.005} />
          <mesh position={[0, 0.172, 0]} material={bmat("#fff6d2", 1.4)}><cylinderGeometry args={[0.033, 0.033, 0.004, 16]} /></mesh>
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- chiếu & tiện ích
const camM = (t: number) => {
  const c = camAt(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ"));
  return { c, q, m: new THREE.Matrix4().compose(new THREE.Vector3(...c.pos), q, new THREE.Vector3(1, 1, 1)) };
};
const kf = (t: number, k: number[][]) => {
  if (t <= k[0][0]) return k[0].slice(1);
  for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const a = k[i], b = k[i + 1], u = smooth(t, a[0], b[0]); return a.slice(1).map((v, j) => lerp(v, b[j + 1], u)); }
  return k[k.length - 1].slice(1);
};
const talk = (t: number, a: number, b: number) => (t > a && t < b ? 0.35 + 0.65 * Math.abs(Math.sin(t * 15.5 + Math.sin(t * 5))) : 0);
const sec = (t: number, a: number, b: number) => smooth(t, a, a + 0.5) * (1 - smooth(t, b, b + 0.4));

export const ABEL: Look = { skin: "#d8a07a", hair: "#2a1f1a", hairStyle: "tousled", beard: "#4a372b", stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2b2522", iris: "#5a3a22", eye: 1.15, brow: 1 };
const PK_A: Look = { skin: "#b98462", hair: "#1c1612", hairStyle: "bald", stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#222", iris: "#2a1c12", eye: 0.95, brow: -1 };
const PK_B: Look = { skin: "#eab793", hair: "#6a3a1f", hairStyle: "long", stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#222", iris: "#2f6a8a", eye: 1.25, brow: 1 };
const ABEL_HIP: V3 = [-1.0, 0.53, 3.15];

const World: React.FC<{ t: number }> = ({ t }) => {
  const { c: cam, q, m } = camM(t);
  const inv = useMemo(() => m.clone().invert(), [t]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = (w: V3) => new THREE.Vector3(...w).applyMatrix4(inv);
  const toW = (v: THREE.Vector3) => v.clone().applyMatrix4(m);
  const scr = (x: number, y: number, d: number) => new THREE.Vector3(((x - W / 2) * d) / F, -((y - HH / 2) * d) / F, -d);

  // ----- ABEL
  const dx = cam.pos[0] - ABEL_HIP[0], dz = cam.pos[2] - ABEL_HIP[2];
  const ry = Math.atan2(dx, dz);
  const sharp = t > C.scrapeA && t < C.scrapeB;
  const s = Math.sin(((t - C.scrapeA) / C.stroke) * Math.PI * 2);
  const up = smooth(t, C.kniveA, C.kniveB);
  const spk = Math.max(talk(t, 10.8, 12.5), talk(t, 16.5, 19.6));
  const br = Math.sin(t * 1.6);
  const calm = 1 - smooth(t, 10.4, 11.0);
  const lookUp = smooth(t, 19.6, 20.6);
  const nod = spk > 0 ? Math.sin(t * 6) * 0.05 : 0;
  const hx = lerp(lerp(0.12, 0.45, sharp ? 1 : 0.4), 0, 1 - calm) * 0 + (sharp ? 0.45 : 0.08) - lookUp * 0.75 + nod;
  const blink = (t * 0.9) % 3.4 < 0.12 ? 0.1 : 1;
  const shrug = sec(t, 12.2, 13.0) * 0.12;
  const aRx = lerp(sharp ? -0.78 + s * 0.2 : lerp(-0.25, -0.8, spk > 0 ? 1 : 0) + Math.sin(t * 2.2) * 0.04, -3.0, up);
  const aRe = lerp(sharp ? -1.15 - s * 0.1 : lerp(-0.5, -1.0, spk > 0 ? 1 : 0), -0.25, up);
  const abel: Partial<Pose> = {
    lean: 0.1 + br * 0.015 + (sharp ? 0.12 : 0) - lookUp * 0.05,
    twist: Math.sin(t * 0.7) * 0.06,
    hx, hy: Math.sin(t * 0.8) * 0.12 + (t > 10.4 ? 0.0 : 0.25 * Math.sin(t * 1.9)) * 0, hz: Math.sin(t * 0.6) * 0.05 + (spk > 0 ? Math.sin(t * 4) * 0.06 : 0),
    aR: [aRx, -0.12 - up * 0.05, aRe], aL: [sharp ? -0.72 : -0.35 - shrug * 3 + (spk > 0 ? Math.sin(t * 5) * 0.2 : 0), 0.12 + (spk > 0 ? 0.25 : 0), sharp ? -1.3 : -0.7],
    lR: [-1.5, -0.06, 1.55], lL: [-1.5, 0.06, 1.55],
    mouth: spk, blink, eye: [Math.sin(t * 1.3) * 0.5, lookUp > 0.5 ? 1 : -0.1 + (sharp ? -0.8 : 0)], brows: spk > 0 ? 0.6 + 0.4 * Math.sin(t * 3) : sharp ? -0.2 : 0.2,
    knife: 1, stone: sharp || t < C.scrapeB, kRot: 0,
  };
  // ----- hai người ngó ra
  const peeks = ([[PK_A, [0.45, 3.4, -1.45], C.faceA, C.faceB, 0.4, -0.3], [PK_B, [-0.35, 3.4, -1.5], C.faceA + 0.6, C.faceB - 0.2, 2.2, 0.23]] as [Look, V3, number, number, number, number][]).map(([lk, pp, a, b, ph, ryy], i) => {
    const vis = sec(t, a, b);
    if (vis < 0.01 || t < 18) return null;
    const sway = Math.sin(t * 1.3 + ph), look = Math.sin(t * 0.9 + ph * 2);
    const fwd = new THREE.Vector3(Math.sin(ryy), 0, Math.cos(ryy));
    const hip: V3 = [pp[0] - fwd.x * (1 - vis) * 0.9, pp[1] + HIP * 0.92 - (1 - vis) * 0.4, pp[2] - fwd.z * (1 - vis) * 0.9];
    const pose: Partial<Pose> = {
      lean: 0.55 + sway * 0.05, hx: 0.55 + Math.sin(t * 1.7 + ph) * 0.1, hy: look * 0.5, hz: sway * 0.1,
      aR: [-0.3 + sway * 0.1, -0.2, -0.5], aL: [i ? -1.6 : -0.2, 0.2, i ? -0.3 : -0.5], mouth: i ? 0.25 : 0, blink: (t * 0.8 + ph) % 3.1 < 0.12 ? 0.1 : 1, eye: [look * 0.6, -0.8], brows: i ? 0.8 : -0.4,
    };
    return <ToonMan key={i} look={lk} pose={pose} hip={hip} ry={ryy} />;
  });
  // ----- tay TÔI
  const brea = Math.sin(t * 1.5) * 4, trem = Math.sin(t * 9) * 1.2;
  const Tt = view([0.64, 0.035, 1.28]);
  const reachK = smooth(t, C.reachA, C.slip) * (1 - smooth(t, C.slip + 0.3, C.slip + 0.9));
  const slipK = smooth(t, C.slip, C.slip + 0.3) * (1 - smooth(t, C.slip + 0.3, C.slip + 0.9));
  const [rx0, ry0, ra0, rc0] = kf(t, [[0, 1500, 1400, -18, 0.6], [1.5, 1500, 1400, -18, 0.6], [2.0, 1500, 870, -18, 0.6], [4.1, 1560, 990, -14, 0.5], [4.9, 1450, 1110, -10, 0.5], [5.9, 1380, 1130, -10, 0.5], [12.2, 1380, 1130, -10, 0.5], [13.3, 1400, 830, -34, 0.9], [17.9, 1400, 840, -34, 0.9], [19.6, 1260, 690, -26, 0.9], [23.8, 1260, 700, -26, 0.9]]);
  const rv = scr(rx0, ry0 + brea * (t < 4 ? 1 : 0.4) + (t > 13 ? trem : 0), 0.46).lerp(Tt.clone().add(new THREE.Vector3(-0.02, 0.0, 0.06)), reachK).add(new THREE.Vector3(slipK * 0.1, -slipK * 0.05, 0));
  const rAng = lerp(ra0, -8, reachK) + slipK * 24, rCurl = lerp(rc0, 0.1, reachK);
  const gest = sec(t, 6.3, 7.4);
  const [lx0, ly0, la0, lc0] = kf(t, [[0, 420, 1400, 16, 0.6], [1.6, 420, 1400, 16, 0.6], [2.2, 420, 880, 16, 0.6], [3.0, 520, 830, 10, 0.8], [4.1, 520, 840, 10, 0.8], [4.9, 500, 1020, 10, 0.6], [5.9, 560, 1130, 8, 0.6], [12.2, 560, 1130, 8, 0.6], [13.3, 1150, 920, -22, 0.8], [17.9, 1150, 925, -22, 0.8], [19.6, 1090, 770, -20, 0.8], [23.8, 1090, 780, -20, 0.8]]);
  const lv = scr(lerp(lx0, 640, gest * 0.5), lerp(ly0, 880, gest) + brea * 0.5, 0.46);
  const mk = (v: THREE.Vector3, ang: number) => {
    const ql = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -deg(ang), "ZXY"));
    return { pos: toW(v), q: q.clone().multiply(ql) };
  };
  const R = mk(rv, rAng), L = mk(lv, lerp(la0, 14, gest));
  // chân + thân TÔI (nhìn thấy khi cúi xuống / ngồi dậy): gắn theo máy quay, quay mặt về hướng nhìn
  const ME_LOOK: Look = { skin: SKIN_ME, hair: "#2a1f1a", hairStyle: "bald", stripe: "#1c1f22", shirt: "#e6e3d6", pants: "#e6e3d6", shoe: "#2a2420", iris: "#4a3a2a", eye: 1, brow: 1 };
  const sitK = smooth(t, 4.4, 5.8), lyK = 1 - smooth(t, 2.4, 4.4);
  const fy = deg(cam.yaw) + Math.PI; // ToonMan nhìn +z; máy quay nhìn -z khi yaw 0
  const fwdv = new THREE.Vector3(-Math.sin(deg(cam.yaw)), 0, -Math.cos(deg(cam.yaw)));
  const meHip: V3 = [cam.pos[0] + fwdv.x * (-0.12), 0.15 + (t < 4.4 ? 0 : 0), cam.pos[2] + fwdv.z * (-0.12)];
  const mePose: Partial<Pose> = {
    lean: lerp(0.7, 0.05, sitK), lR: [lerp(-1.5, -1.25, sitK), -0.07, lerp(0.05, 0.6, sitK)], lL: [lerp(-1.5, -1.2, sitK), 0.07, lerp(0.05, 0.75, sitK)],
  };
  void lyK;
  return <>
    {t > 4.3 && <ToonMan look={ME_LOOK} pose={mePose} hip={[meHip[0], 0.13, meHip[2]]} ry={fy} body />}
    <ToonMan look={ABEL} pose={abel} hip={ABEL_HIP} ry={ry} />
    {peeks}
    <ToonHand pos={L.pos} q={L.q} curl={lerp(lc0, 0.05, gest)} side={-1} />
    <ToonHand pos={R.pos} q={R.q} curl={rCurl} side={1} hold={t > 12.6} />
  </>;
};

// ---------------------------------------------------------------- lớp phủ 2D: chùm sáng đèn pin, tối, vignette
export const bmatX = bmat;
const Overlay: React.FC<{ t: number }> = ({ t }) => {
  const { m } = camM(t);
  const inv = m.clone().invert();
  const pr = (q: V3) => { const v = new THREE.Vector3(...q).applyMatrix4(inv); const d = -v.z; return { x: W / 2 + (F * v.x) / d, y: HH / 2 - (F * v.y) / d, d }; };
  const k = smooth(t, C.lookA, C.lookA + 1.6);
  const tgt: V3 = t < C.lookA + 1.2 ? [-1.0, 0.95, 3.2] : [0.1, 3.4, -1.0];
  const ts = pr(tgt); void k;
  const dark = 0.3 + Math.max(0, 1 - Math.min(1, lampI(t))) * 0.5;
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Defs s={NS.gouache} />
      {t >= C.click && t > 5.2 && ts.d > 0.6 && <ellipse cx={ts.x} cy={ts.y} rx={300} ry={270} fill="url(#cone)" style={{ mixBlendMode: "screen" }} opacity={0.5 + 0.08 * Math.sin(t * 40)} />}
      <rect width={W} height={HH} fill="#05070a" opacity={dark} />
      <rect width={W} height={HH} fill="url(#vig)" opacity={0.6} />
    </svg>
  );
};

const useConc = () => {
  const [o, setO] = useState<Assets["conc"] | null>(null);
  const [h] = useState(() => delayRender("conc", { timeoutInMilliseconds: 120000 }));
  useEffect(() => { Promise.all([loadTex("column/conc-wall.jpg", true), loadTex("column/conc-normal.jpg"), loadTex("column/conc-roughness.jpg")]).then(([map, normal, rough]) => { setO({ map, normal, rough }); continueRender(h); }); }, [h]);
  return o;
};

export const ColumnP1Toon: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const conc = useConc();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / COL_FPS;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) contrast(1.04)" }}>
        {conc && (
          <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
            <CameraRig t={t} />
            <hemisphereLight args={["#9fb0b0", "#2a2f30", 0.6]} />
            <Cell t={t} conc={conc} toon />
            <World t={t} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Overlay t={t} />
    </AbsoluteFill>
  );
};

// ---- xuất cho Part2.tsx
export { Part, Blob, kf, talk, sec, F, W, HH, SKIN_ME, PK_A, PK_B, useConc, tmat, omat, bmat };
