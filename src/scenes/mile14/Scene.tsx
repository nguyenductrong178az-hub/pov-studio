// Mile 14 · Tập 1 · CẢNH THỬ bối cảnh (C15–C16): đi tới xe bán tải dưới mưa, 2:18 AM.
// Hướng "gần thật": chất liệu PBR (MeshStandard/Physical), đèn vật lý, tone mapping ACES, sương, mưa hạt.
// Chưa có Cole: mô hình người sẽ thêm khi có mô hình Meshy (C17).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 30;
export const DURATION_S = 3.5;
type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number, a: number, b: number) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
// deterministic hash → [0,1)
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- textures
export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, color = true) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const tx = new THREE.CanvasTexture(cv);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  if (color) tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  return tx;
};
// bùn ướt: nền nâu sẫm, vệt bánh xe, vũng nước (vũng = roughness thấp)
export const useMud = () => useMemo(() => {
  const blobs = Array.from({ length: 90 }, (_, i) => ({ x: rnd(i) * 1024, y: rnd(i + 99) * 1024, r: 20 + rnd(i + 7) * 90 }));
  const col = canvasTex(1024, 1024, (c) => {
    c.fillStyle = "#4a3c30"; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5000; i++) { const g = 25 + rnd(i * 3) * 40; c.fillStyle = `rgba(${g + 12},${g + 4},${g - 4},.35)`; c.fillRect(rnd(i) * 1024, rnd(i + 1) * 1024, 2 + rnd(i + 2) * 5, 2 + rnd(i + 5) * 5); }
    c.fillStyle = "rgba(15,12,10,.55)"; for (const x of [330, 470, 560, 700]) c.fillRect(x, 0, 46, 1024); // vệt bánh
    blobs.forEach((b) => { c.fillStyle = "rgba(20,22,26,.8)"; c.beginPath(); c.ellipse(b.x, b.y, b.r, b.r * 0.6, 0, 0, 7); c.fill(); });
  });
  const rough = canvasTex(1024, 1024, (c) => {
    c.fillStyle = "#9a9a9a"; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 3000; i++) { const g = 120 + rnd(i * 5) * 90; c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(rnd(i + 3) * 1024, rnd(i + 4) * 1024, 3, 3); }
    c.fillStyle = "#3a3a3a"; for (const x of [330, 470, 560, 700]) c.fillRect(x + 6, 0, 34, 1024);
    blobs.forEach((b) => { c.fillStyle = "#0c0c0c"; c.beginPath(); c.ellipse(b.x, b.y, b.r * 0.9, b.r * 0.55, 0, 0, 7); c.fill(); });
  }, false);
  for (const t of [col, rough]) t.repeat.set(3, 3);
  return { col, rough };
}, []);
export const useBark = () => useMemo(() => canvasTex(128, 512, (c) => {
  c.fillStyle = "#2a1f18"; c.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(10,8,6,${0.3 + rnd(i) * 0.5})`; c.fillRect(rnd(i + 1) * 128, rnd(i + 2) * 512, 2 + rnd(i + 3) * 4, 20 + rnd(i + 4) * 60); }
}), []);
export const useGlow = () => useMemo(() => canvasTex(256, 256, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,250,235,1)"); g.addColorStop(0.08, "rgba(255,240,210,.9)"); g.addColorStop(0.3, "rgba(255,220,170,.25)"); g.addColorStop(1, "rgba(255,200,150,0)");
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
}), []);
const useTarp = () => useMemo(() => canvasTex(512, 512, (c) => {
  c.fillStyle = "#1d2c2a"; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(0,0,0,${0.2 + rnd(i) * 0.3})`; c.lineWidth = 2 + rnd(i + 1) * 6; c.beginPath(); const y = rnd(i + 2) * 512; c.moveTo(0, y); c.bezierCurveTo(170, y + 30 * (rnd(i + 3) - 0.5), 340, y - 30 * rnd(i + 4), 512, y + 20 * (rnd(i + 5) - 0.5)); c.stroke(); }
}), []);

// ---------------------------------------------------------------- layout (m)
// Đường đất chạy theo trục z. Camera đi từ z=+9 về phía xe bán tải.
// Xe bán tải đỗ lệch xuống lề phải, đầu xe hướng về phía camera (đèn pha chói ống kính).
export const TRUCK = { x: 1.9, z: -1.5, yaw: deg(-9) };
// xe tuần tra của TÔI (Crown Vic, mô hình car_police.fbx) đỗ sau bán tải, mũi xe về −z; người bước xuống ở C14d, đứng ở chỗ bắt đầu C15
export const MY_CAR = { x: 1.9, z: 8.8 };
const CRUISER = { x: -1.4, z: -9.5, yaw: deg(3) };

// ---------------------------------------------------------------- camera (POV, 1,6 m)
const STEP_T = [0.25, 0.75, 1.25, 1.75]; // 4 bước (C15)
export const RAW_HFOV = 130;
const VFOV = (2 * Math.atan(Math.tan(deg(RAW_HFOV / 2)) * (9 / 16)) * 180) / Math.PI;
let C17 = false;
let TALK = false;
let WALK = false; // C15–C16: đi 4 bước tới xe (mô hình xe thật), dừng, đèn pin rọi vào cabin trống (5 s)
export const WALK_DURATION_S = 5.0;
export const WALK_LINES = { me16: [2.25, 4.84] as const }; // "Sheriff's office! Anybody in there?"
let CABIN = false; // C20–C21: đi vòng đầu xe, vũng nước trên capô gợn, cúi soi ghế phụ (7,5 s)
export const CABIN_DURATION_S = 7.5;
// toạ độ cục bộ của xe (m, +z = đầu xe, +x = bên lái) → thế giới (bỏ qua độ nghiêng 2°)
export const carW = (lx: number, ly: number, lz: number): V3 => {
  const c = Math.cos(TRUCK.yaw), s = Math.sin(TRUCK.yaw);
  return [TRUCK.x + lx * c + lz * s, ly, TRUCK.z - lx * s + lz * c];
};
let HOOD_Y = 0.85; // chiều cao mặt capô (đo bằng tia khi nạp mô hình xe)
const PUDDLE_L: V3 = [-0.2, 0, 1.55]; // vũng nước trên capô (cục bộ, y lấy từ HOOD_Y)
export const RIPPLE_T = 1.05; // C20: vũng nước gợn một vòng — chỉ người xem kịp thấy
const yawPitchTo = (from: V3, to: V3) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  return { yaw: (Math.atan2(-dx, -dz) * 180) / Math.PI, pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI };
};
const cabinCam = (t: number) => {
  // đường đi: từ chỗ đứng cạnh Cole vòng qua góc đầu xe bên phụ, dừng cạnh cửa kính ghế phụ
  const P0: V3 = [1.1, 0, 3.4], C: V3 = [-0.3, 0, 1.0], P1: V3 = [carW(-1.08, 0, 0.15)[0], 0, carW(-1.08, 0, 0.15)[2]];
  const u = smooth(t, 0.15, 2.8);
  const bz = (a: number, b: number, c: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;
  const moving = t > 0.15 && t < 2.8 ? 1 : 0;
  const phase = clamp01((t - 0.15) / 2.65) * 6 * Math.PI; // 6 bước
  const bob = moving * 0.03 * Math.abs(Math.sin(phase));
  const sway = moving * 0.012 * Math.sin(phase / 2);
  const bend = smooth(t, 2.7, 3.5); // cúi xuống ngang cửa kính (mắt 1,6 → 1,2 m)
  const breathe = 0.006 * Math.sin(t * 2.3);
  const pos: V3 = [bz(P0[0], C[0], P1[0]), 1.6 - 0.1 * bend - bob + breathe, bz(P0[2], C[2], P1[2])];
  // nhìn: thân xe → vũng nước trên capô (lướt qua, không dừng) → dọc hông xe → ghế phụ
  const tCar = carW(0, 1.1, -0.2), tPud = carW(PUDDLE_L[0], HOOD_Y, PUDDLE_L[2]), tSide = carW(-0.9, 1.05, -0.2), tSeat = carW(-0.4, 0.62, 0.12);
  const a = yawPitchTo(pos, tCar), b = yawPitchTo(pos, tPud), c = yawPitchTo(pos, tSide), d = yawPitchTo(pos, tSeat);
  const k1 = smooth(t, 0.2, 0.75), k2 = smooth(t, 1.45, 2.1), k3 = smooth(t, 2.6, 3.4);
  const wrap = (x: number, ref: number) => x + 360 * Math.round((ref - x) / 360);
  let yaw = a.yaw, pitch = a.pitch;
  yaw = lerp(yaw, wrap(b.yaw, yaw), k1); pitch = lerp(pitch, b.pitch, k1);
  yaw = lerp(yaw, wrap(c.yaw, yaw), k2); pitch = lerp(pitch, c.pitch, k2);
  yaw = lerp(yaw, wrap(d.yaw, yaw), k3); pitch = lerp(pitch, d.pitch, k3);
  return { pos: [pos[0] + sway, pos[1], pos[2]] as V3, yaw: yaw + 0.8 * Math.sin(t * 0.9), pitch: pitch - bob * 30 + breathe * 30, roll: sway * 60 + 0.5 * Math.sin(t * 1.3) };
};
const HAT = false; // chủ kênh 26.11: bỏ mũ
const HEAD_UP = -0.08; // ngẩng đầu nhìn người đối diện (động tác gốc cúi xuống) // cảnh thử nói chuyện C17–C19 (7,5 s)
// thoại (giây) theo kịch bản C17–C19; phụ đề được ffmpeg vẽ SAU bước mắt cá (để chữ không bị cong); Cole nói ở dòng 0 và 2
export const TALK_LINES = [
  // giây = lúc có tiếng thật trong file (out/audio/mile14-c17, đo bằng silencedetect); file đặt ở 1,16 / 3,81 / 6,38 s (câu sau bắt đầu ≥0,3 s sau khi file trước hết)
  { who: "COLE", text: "Already looked. It's empty.", a: 1.3, b: 3.15 },
  { who: "ME", text: "Cole! You beat me here.", a: 3.94, b: 5.74 },
  { who: "COLE", text: "Engine was running when I pulled up.", a: 6.55, b: 8.33 },
];
export const TALK_DURATION_S = 8.8;
export const TALK_FILES = [1.16, 3.81, 6.38]; // lúc bắt đầu file giọng 01-cole, 02-me, 03-cole
export const CABIN_FILES = [3.6]; // 04-me "Passenger seat. Jacket's soaking wet."
// thời gian động tác "Talking": chạy đủ tốc độ khi Cole nói, chậm 0,15× lúc im (vẫn thở, không đứng đơ)
const talkAnimT = (t: number) => {
  let a = 0;
  for (let x = 0; x < t; x += 1 / 120) {
    const speaking = TALK_LINES.some((l) => l.who === "COLE" && x >= l.a && x < l.b);
    a += (speaking ? 0.04 : 0.03) / 120; // Cole bí ẩn: gần như bất động, cử chỉ rất ít (chủ kênh 29.11)
  }
  return a;
};
const C17_TURN = 0.9; // ảnh thử C17: camera đã quay phải 120°, nhìn Cole
// camera C15 (đi bộ) cho Lot.tsx (C14d trộn sang camera này ở 0,6 s cuối)
// Lot.tsx (C17–C21 trong cùng thế giới với C15): chế độ cảnh + thời điểm 0 của cảnh tính theo đồng hồ SceneWorld
export type SceneMode = "walk" | "talk" | "cabin";
let MODE_T0 = 0;
export const setSceneMode = (m: SceneMode, t0: number) => { C17 = m !== "walk"; TALK = m === "talk"; CABIN = m === "cabin"; MODE_T0 = t0; };
export const sceneCamAt = (t: number, m: SceneMode) => { const a = [CABIN, C17, TALK]; C17 = m !== "walk"; TALK = m === "talk"; CABIN = m === "cabin"; const r = camAt(t); [CABIN, C17, TALK] = a; return r; };
// Lot.tsx (C22+): Cole đổi chỗ khi ở ngoài khung hình (đứng sát sau lưng TÔI); null = chỗ cũ COLE_POS
let COLE_AT: V3 | null = null, COLE_YAW = 0;
export const setColeAt = (p: V3 | null, faceTo?: V3) => { COLE_AT = p; if (p && faceTo) COLE_YAW = Math.atan2(faceTo[0] - p[0], faceTo[2] - p[2]); };
export const walkCamAt = (t: number) => { const a = [CABIN, C17]; CABIN = false; C17 = false; const r = camAt(t); [CABIN, C17] = a; return r; };
// Lot.tsx vẽ lại thế giới C15 trong C14b–C14d: bật chế độ đi bộ cho chất liệu (mặt đường, kính xe)
export const setSceneWalk = (w: boolean) => { WALK = w; };
const camAt = (t: number) => {
  if (CABIN) return cabinCam(t);
  if (C17) {
    const b = 0.006 * Math.sin(t * 2.1);
    // C16→C17: đang soi cabin, giọng Cole sau lưng → giật quay phải 118° (0,9→1,35 s), khựng, lùi nửa bước
    const turn = smooth(t, C17_TURN, C17_TURN + 0.45);
    const overshoot = 6 * Math.sin(clamp01((t - C17_TURN - 0.45) / 0.5) * Math.PI) * (t > C17_TURN + 0.45 ? 1 : 0);
    const back = 0.18 * (TALK ? smooth(t, 3.45, 4.0) : smooth(t, C17_TURN + 0.5, C17_TURN + 1.1)); // C18: lùi nửa bước khi giật mình
    // C19: Cole hất cằm về phía xe → camera quay theo về xe
    const follow = TALK ? smooth(t, 7.8, 8.5) : 0;
    const shake = turn > 0 && turn < 1 ? 1.2 * Math.sin(t * 40) : 0;
    return { pos: [1.1 - back * 0.3, 1.6 + b, 3.4 - back * 0.5] as V3, yaw: lerp(lerp(-16, -118, turn) - overshoot, -38, follow) + 1.2 * Math.sin(t * 0.8), pitch: lerp(lerp(-8, 3, turn), -6, follow) + b * 40 + shake, roll: lerp(0.5, -1.5, turn) };
  }
  const walk = smooth(t, 0.1, 2.0);
  const z = lerp(8.5, 3.4, walk), x = lerp(0.4, 1.1, walk);
  const phase = clamp01((t - 0.1) / 1.9) * 4 * Math.PI; // 2 chu kỳ bước
  const moving = walk > 0 && walk < 1 ? 1 : 0;
  const bob = moving * 0.028 * Math.abs(Math.sin(phase));
  const sway = moving * 0.012 * Math.sin(phase / 2);
  // dừng lại, cúi nhẹ nhìn vào cabin (C16), thở
  const look = smooth(t, 2.0, 2.7);
  const breathe = 0.006 * Math.sin(t * 2.1);
  const yaw = lerp(-6, -18, look) + 1.2 * Math.sin(t * 0.9);
  const pitch = lerp(-4, -9, look) + breathe * 40 - bob * 30;
  const roll = sway * 60 + 0.6 * Math.sin(t * 1.3);
  return { pos: [x + sway, 1.6 - bob + breathe, z] as V3, yaw, pitch, roll };
};
const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.fog = new THREE.FogExp2(0x0a0f16, 0.055);
    scene.background = new THREE.Color(0x05080c);
    const { pos, yaw, pitch, roll } = camAt(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.rotation.order = "YXZ";
    cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 200;
    cam.updateProjectionMatrix();
  }, [camera, gl, scene, t]);
  return null;
};

// đèn pin trong tay (ngoài khung hình) ở cảnh nói chuyện: rọi ngực Cole (C18), hắt sáng lên mặt
const HandFlash: React.FC<{ t: number }> = ({ t }) => {
  const { scene } = useThree();
  const light = useMemo(() => new THREE.SpotLight("#f4f6ff", 38, 25, deg(18), 0.5, 2), []);
  useLayoutEffect(() => { scene.add(light.target); return () => { scene.remove(light.target); }; }, [scene, light]);
  // đèn ở tay phải, thấp hơn mắt 35 cm; chiếu theo hướng nhìn, hơi chúc xuống (ngực Cole)
  const { pos, yaw, pitch } = camAt(t);
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(deg(pitch - (CABIN ? 0 : 4)), deg(yaw), 0, "YXZ"));
  const p = new THREE.Vector3(pos[0], pos[1] - (CABIN ? 0.06 : 0.35), pos[2]) // C21: tay giơ đèn qua mép cửa kính.add(new THREE.Vector3(0.15, 0, 0).applyEuler(new THREE.Euler(0, deg(yaw), 0)));
  light.position.copy(p);
  light.intensity = WALK ? (t < 0.35 ? 0 : lerp(14, 30, smooth(t, 1.8, 2.4))) : CABIN ? 9 : 38; light.angle = deg(CABIN ? 13 : 18);
  // tia hội tụ vào điểm đang nhìn (cách mắt 1,5 m), không chiếu song song bên dưới tầm mắt
  light.target.position.copy(new THREE.Vector3(...pos).add(dir.multiplyScalar(CABIN ? 1.1 : WALK ? 7 : 3)));
  light.target.updateMatrixWorld();
  return <primitive object={light} />;
};

// ---------------------------------------------------------------- ground + forest
// zMax: đường đất chỉ kéo tới mép đường hạt 9 (C14b rẽ vào từ đó)
const Ground: React.FC<{ zMax?: number }> = ({ zMax = 30 }) => {
  const mud = useMud();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (zMax - 30) / 2]} receiveShadow>
        <planeGeometry args={[16, zMax + 30, 1, 1]} />
        <meshPhysicalMaterial map={mud.col} color={WALK ? "#5e5e5e" : "#ffffff"} roughnessMap={mud.rough} roughness={1} metalness={0} clearcoat={WALK ? 0.3 : 0.5} clearcoatRoughness={WALK ? 0.25 : 0.12} /> {/* C15: đèn pha chiếu thẳng xuống mặt đường trước chân → hạ độ tương phản vũng bùn */}
      </mesh>
      {/* lề cỏ ướt hai bên */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[s * 14, 0.01, (zMax - 30) / 2]} receiveShadow>
          <planeGeometry args={[12, zMax + 30]} />
          <meshStandardMaterial color="#141b12" roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
};

const Forest: React.FC<{ far?: boolean }> = ({ far }) => {
  const bark = useBark();
  const trees = useMemo(() => {
    const out: { x: number; z: number; h: number; r: number }[] = [];
    for (let i = 0; i < 260; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * ((far ? 13 : 8.5) + rnd(i) * (far ? 18 : 22));
      const z = 14 - rnd(i + 500) * 70;
      out.push({ x, z, h: 14 + rnd(i + 900) * 16, r: 0.18 + rnd(i + 77) * 0.22 });
    }
    return out;
  }, [far]);
  const needle = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0d1a12", roughness: 0.85 }), []);
  const trunk = useMemo(() => new THREE.MeshStandardMaterial({ map: bark, roughness: 0.9 }), [bark]);
  return (
    <group>
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]}>
          <mesh material={trunk} position={[0, tr.h * 0.5, 0]} castShadow>
            <cylinderGeometry args={[tr.r * 0.6, tr.r, tr.h, 8]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => {
            const y = tr.h * (0.35 + k * 0.14), rr = (1.9 - k * 0.32) * (0.8 + rnd(i + k) * 0.4);
            return (
              <mesh key={k} material={needle} position={[0, y, 0]} rotation={[0, rnd(i * 7 + k) * 6, 0]}>
                <coneGeometry args={[rr, tr.h * 0.26, 9]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- vehicles
const rbox = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
const Wheel: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow><cylinderGeometry args={[0.4, 0.4, 0.3, 28]} /><meshStandardMaterial color="#0d0d0e" roughness={0.6} /></mesh>
    <mesh position={[0, 0.155, 0]}><cylinderGeometry args={[0.22, 0.22, 0.02, 20]} /><meshStandardMaterial color="#8d9196" metalness={0.9} roughness={0.35} /></mesh>
  </group>
);

const Pickup: React.FC<{ t: number }> = ({ t }) => {
  const glow = useGlow();
  const tarpTex = useTarp();
  const paint = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#4a1414", metalness: 0.55, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08 }), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0a0d10", metalness: 0, roughness: 0.05, transmission: 0.35, transparent: true, opacity: 0.55 }), []);
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a9adb3", metalness: 1, roughness: 0.25 }), []);
  const heads = useMemo(() => [0, 1].map(() => {
    const l = new THREE.SpotLight("#ffe8c8", 220, 60, deg(30), 0.5, 2);
    l.target.position.set(0, -2.6, 12); l.add(l.target);
    return l;
  }), []);
  const idle = 0.004 * Math.sin(t * 52); // máy nổ: rung nhẹ
  // xe cục bộ: +z = đầu xe
  return (
    <group position={[TRUCK.x, 0, TRUCK.z]} rotation={[0, TRUCK.yaw, deg(-2.5)]}>
      <group position={[0, idle, 0]}>
        {/* khung + cabin */}
        <mesh geometry={rbox(1.95, 0.75, 5.4, 0.1)} material={paint} position={[0, 0.85, 0]} castShadow receiveShadow />
        <mesh geometry={rbox(1.85, 0.8, 1.9, 0.14)} material={paint} position={[0, 1.6, 0.35]} castShadow />
        {/* kính chắn gió + cửa sổ */}
        <mesh material={glass} position={[0, 1.65, 1.31]} rotation={[deg(-28), 0, 0]}><planeGeometry args={[1.7, 0.72]} /></mesh>
        <mesh material={glass} position={[0.93, 1.66, 0.35]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.6, 0.56]} /></mesh>
        <mesh material={glass} position={[-0.93, 1.66, 0.35]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.6, 0.56]} /></mesh>
        {/* lưới tản nhiệt, cản */}
        <mesh geometry={rbox(1.0, 0.36, 0.04, 0.015)} position={[0, 0.95, 2.71]}><meshStandardMaterial color="#121314" roughness={0.5} metalness={0.3} /></mesh>
        <mesh geometry={rbox(2.0, 0.22, 0.2, 0.05)} material={chrome} position={[0, 0.5, 2.72]} />
        {/* thùng xe phủ bạt (C20: vũng nước trên bạt) */}
        <mesh position={[0, 1.28, -1.45]} castShadow>
          <boxGeometry args={[1.8, 0.12, 2.3]} />
          <meshPhysicalMaterial map={tarpTex} roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.1} />
        </mesh>
        <mesh position={[0.1, 1.345, -1.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.38, 32]} />
          <meshPhysicalMaterial color="#0c1214" roughness={0.02} metalness={0.1} clearcoat={1} transparent opacity={0.85} />
        </mesh>
        {/* đèn trần cabin sáng (cửa lái mở) */}
        <pointLight position={[0.3, 1.85, 0.4]} color="#ffcf8a" intensity={2.2} distance={3.2} decay={2} />
        {/* cửa lái mở (bên trái xe = +x khi đầu xe hướng +z) */}
        <group position={[0.97, 0, 1.25]} rotation={[0, deg(62), 0]}>
          <mesh geometry={rbox(0.08, 1.15, 1.25, 0.03)} material={paint} position={[0, 1.08, -0.62]} castShadow />
          <mesh material={glass} position={[0.045, 1.72, -0.62]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.1, 0.5]} /></mesh>
        </group>
        {/* bánh */}
        {([[0.92, 0.4, 1.75], [-0.92, 0.4, 1.75], [0.92, 0.4, -1.7], [-0.92, 0.4, -1.7]] as V3[]).map((p, i) => <Wheel key={i} p={p} />)}
        {/* đèn pha: nguồn sáng + quầng chói */}
        {[-0.68, 0.68].map((x, i) => (
          <group key={x} position={[x, 1.02, 2.8]}>
            <mesh><circleGeometry args={[0.11, 24]} /><meshBasicMaterial color="#fff6e0" toneMapped={false} /></mesh>
            <sprite scale={[1.3, 1.3, 1]} position={[0, 0, 0.05]}><spriteMaterial map={glow} color="#ffe6c0" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} /></sprite>
            <primitive object={heads[i]} />
          </group>
        ))}
        {/* đèn hậu đỏ */}
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} position={[x, 1.0, -2.71]}><boxGeometry args={[0.12, 0.3, 0.02]} /><meshBasicMaterial color="#ff1a1a" toneMapped={false} /></mesh>
        ))}
      </group>
    </group>
  );
};

// xe tuần tra của Cole: tắt đèn, chỉ là khối tối có chữ SHERIFF trơn
const Cruiser: React.FC = () => {
  const paint = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#d9dcdf", metalness: 0.4, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }), []);
  const dark = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0b0e12", metalness: 0.5, roughness: 0.3, clearcoat: 1 }), []);
  return (
    <group position={[CRUISER.x, 0, CRUISER.z]} rotation={[0, CRUISER.yaw, 0]}>
      <mesh geometry={rbox(1.9, 0.7, 5.0, 0.12)} material={paint} position={[0, 0.75, 0]} castShadow />
      <mesh geometry={rbox(1.7, 0.6, 2.4, 0.18)} material={dark} position={[0, 1.38, -0.2]} castShadow />
      <mesh geometry={rbox(1.2, 0.1, 0.3, 0.04)} material={dark} position={[0, 1.73, -0.1]} />
      {([[0.9, 0.38, 1.6], [-0.9, 0.38, 1.6], [0.9, 0.38, -1.6], [-0.9, 0.38, -1.6]] as V3[]).map((p, i) => <Wheel key={i} p={p} />)}
    </group>
  );
};

// ---------------------------------------------------------------- rain
// Vệt mưa xác định theo thời gian (render từng khung cho kết quả giống nhau).
const N_RAIN = 2500;
const Rain: React.FC<{ t: number }> = ({ t }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_RAIN * 6), 3));
    return g;
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cam = camAt(t).pos;
  for (let i = 0; i < N_RAIN; i++) {
    const x = cam[0] - 9 + rnd(i) * 18, z = cam[2] - 16 + rnd(i + 1e4) * 20;
    const H = 9, speed = 9 + rnd(i + 2e4) * 3;
    const y = H - ((rnd(i + 3e4) * H + t * speed) % H);
    const len = 0.32;
    pos.setXYZ(i * 2, x, y, z);
    pos.setXYZ(i * 2 + 1, x - 0.05, y - len, z + 0.015);
  }
  pos.needsUpdate = true;
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#6f7f92" transparent opacity={0.06} depthWrite={false} />
    </lineSegments>
  );
};
// mưa sáng rực trong luồng đèn pha: một khối hạt riêng, đặt trong hình nón đèn
const BeamRain: React.FC<{ t: number }> = ({ t }) => {
  const N = 700;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    return g;
  }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < N; i++) {
    const d = 0.3 + rnd(i + 5e4) * 4.0; // khoảng cách trước đèn
    const spread = 0.15 + d * 0.3;
    const lx = (rnd(i + 6e4) - 0.5) * 2 * spread + (i % 2 ? 0.68 : -0.68);
    const H = 2.6, speed = 9.5;
    const ly = H - ((rnd(i + 7e4) * H + t * speed) % H);
    // xe quay ~180°: đầu xe hướng về +z thế giới
    const wx = TRUCK.x + lx + d * Math.sin(TRUCK.yaw), wz = TRUCK.z + 2.75 + d * Math.cos(TRUCK.yaw);
    pos.setXYZ(i * 2, wx, ly, wz);
    pos.setXYZ(i * 2 + 1, wx - 0.04, ly - 0.22, wz);
  }
  pos.needsUpdate = true;
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#fff1d8" transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </lineSegments>
  );
};
// luồng sáng thấy được trong mưa/sương (hình nón cộng sáng rất nhẹ)
const Beams: React.FC = () => (
  <group position={[TRUCK.x, 0, TRUCK.z]} rotation={[0, TRUCK.yaw, 0]}>
    {[-0.68, 0.68].map((x) => (
      <mesh key={x} position={[x, 0.9, 2.75 + 5]} rotation={[-Math.PI / 2 - deg(2), 0, 0]}>
        <coneGeometry args={[3.2, 10, 40, 1, true]} />
        <meshBasicMaterial color="#ffe2b8" transparent opacity={0.045} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    ))}
  </group>
);

// ---------------------------------------------------------------- POV hand + flashlight
// Tay phải cầm đèn pin, tay áo mưa xanh than #2a3a4f có dải phản quang vàng (Serienbuch).
const PovRig: React.FC<{ t: number }> = ({ t }) => {
  const { pos, yaw, pitch, roll } = camAt(t);
  const target = useMemo(() => new THREE.Object3D(), []);
  const on = t > 0.35; // bật đèn pin ở bước đầu
  const swing = 0.03 * Math.sin(clamp01((t - 0.1) / 1.9) * 4 * Math.PI) * (t < 2 ? 1 : 0);
  const raise = smooth(t, 1.9, 2.5);
  const hx = 0.2 + swing * 0.5, hy = -0.27 + 0.06 * raise + swing, hz = -0.45;
  const sleeve = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#2a3a4f", roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2 }), []);
  const reflect = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8d23a", emissive: "#5a4c08", roughness: 0.4 }), []);
  const skin = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#c99a7c", roughness: 0.55, sheen: 0.4 }), []);
  return (
    <group position={pos} rotation={new THREE.Euler(deg(pitch), deg(yaw), deg(roll), "YXZ")}>
      <group position={[hx, hy, hz]} rotation={[deg(8 + 6 * raise), deg(-6), deg(-4)]}>
        {/* đèn pin */}
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.019, 0.24, 20]} /><meshStandardMaterial color="#1a1b1d" metalness={0.8} roughness={0.35} /></mesh>
        <mesh position={[0, 0, -0.13]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.024, 0.04, 20]} /><meshStandardMaterial color="#222" metalness={0.9} roughness={0.25} /></mesh>
        {on && <mesh position={[0, 0, -0.151]}><circleGeometry args={[0.025, 20]} /><meshBasicMaterial color="#fffaf0" toneMapped={false} /></mesh>}
        <primitive object={target} position={[0, -0.6, -8]} />
        {on && <spotLight target={target} position={[0, 0, -0.16]} color="#f4f6ff" intensity={70} distance={30} angle={deg(13)} penumbra={0.35} decay={2} />}
        {/* bàn tay nắm đèn */}
        <mesh position={[0.005, -0.012, 0.03]} scale={[0.045, 0.04, 0.06]}><sphereGeometry args={[1, 20, 16]} /><primitive object={skin} attach="material" /></mesh>
        {/* tay áo */}
        <mesh position={[0.06, -0.08, 0.22]} rotation={[deg(65), deg(-12), 0]}><cylinderGeometry args={[0.055, 0.065, 0.42, 20]} /><primitive object={sleeve} attach="material" /></mesh>
        <mesh position={[0.045, -0.05, 0.12]} rotation={[deg(65), deg(-12), 0]}><cylinderGeometry args={[0.057, 0.057, 0.035, 20]} /><primitive object={reflect} attach="material" /></mesh>
      </group>
    </group>
  );
};


// ---------------------------------------------------------------- Người trong cảnh (mô hình FBX chủ kênh gửi)
// woman01.fbx: mô hình tĩnh (không có xương), chất liệu PBR (basecolor/normal/roughness/metallic).
// Tạm đứng vào vị trí của Cole ở C17 để thử mức "người thật". Thở nhẹ bằng cách lắc cả khối rất ít.
const COLE_POS: V3 = [2.25, 0, 4.1];
const PERSON_H = 1.85; // m (Cole: cao, vai rộng)
const PERSON_FILE = "mile14/talk-c.fbx"; // mô hình nam có xương Mixamo, chủ kênh gửi 26.11.2026
// Tải mô hình NGOÀI ThreeCanvas: canvas chỉ vẽ lại theo khung hình, nên mô hình phải có sẵn trước khi chụp.
// Mọi file FBX (người, mũ, xe, cây) dùng chung một LoadingManager → chỉ dựng cảnh khi cả texture nhúng đã tải xong.
const ASSET_FILES = { person: PERSON_FILE, hat: "mile14/hat.fbx", car: "mile14/car.fbx" } as const;
// cây: đã chuyển sẵn thành .bin gọn (scripts/mile14_trees.mjs), không tải FBX gốc 15–27 MB trong trình duyệt
const TREE_FILES = { tree1: "mile14/tree1.bin", tree2: "mile14/tree2.bin" } as const;
type TreeKey = keyof typeof TREE_FILES;
type Assets = Record<keyof typeof ASSET_FILES, THREE.Group> & { trees: Record<TreeKey, THREE.BufferGeometry> };
export const loadTreeBin = async (file: string) => {
  const buf = await (await fetch(staticFile(file))).arrayBuffer();
  const [nb, nl] = new Uint32Array(buf, 0, 2);
  const nv = nb + nl;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(buf, 8, nv * 3), 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(buf, 8 + nv * 12, nv * 3), 3, true));
  geo.addGroup(0, nb, 0); geo.addGroup(nb, nl, 1);
  geo.computeBoundingSphere();
  return geo;
};
export type SceneAssets = Assets;
export const useSceneAssets = (on: boolean) => useAssets(on);
const useAssets = (on: boolean) => {
  const [obj, setObj] = useState<Assets | null>(null);
  const [handle] = useState(() => (on ? delayRender("FBX assets", { timeoutInMilliseconds: 600000 }) : null));
  useEffect(() => {
    if (handle === null) return;
    // tải lần lượt từng file, mỗi file một LoadingManager riêng (tải song song làm mất texture nhúng của người)
    const loadOne = (file: string) => new Promise<THREE.Group | null>((res) => {
      let g: THREE.Group | null = null;
      const mgr = new THREE.LoadingManager(() => res(g));
      mgr.onError = (u) => console.warn("thiếu file", u); // vd. ảnh không nhúng trong FBX → bỏ qua
      new FBXLoader(mgr).load(staticFile(file), (x) => { g = x; }, undefined, (e) => { console.error(e); res(null); });
    });
    (async () => {
      const out: Partial<Record<keyof typeof ASSET_FILES, THREE.Group>> = {};
      for (const k of Object.keys(ASSET_FILES) as (keyof typeof ASSET_FILES)[]) {
        const g = await loadOne(ASSET_FILES[k]);
        if (!g) { continueRender(handle); return; }
        out[k] = g;
      }
      const trees: Partial<Record<TreeKey, THREE.BufferGeometry>> = {};
      for (const k of Object.keys(TREE_FILES) as TreeKey[]) trees[k] = await loadTreeBin(TREE_FILES[k]);
      for (const k of COLE_CLIP_NAMES) COLE_CLIPS[k] = THREE.AnimationClip.parse(await (await fetch(staticFile(`mile14/anim/${k}.json`))).json());
      setObj({ ...(out as Assets), trees: trees as Record<TreeKey, THREE.BufferGeometry> });
    })();
  }, [handle]);
  useEffect(() => { if (obj && handle !== null) setTimeout(() => continueRender(handle), 1500); }, [obj, handle]);
  return obj;
};
// ---- động tác Mixamo thật cho Cole (chủ kênh gửi 29.11.2026; scripts/mile14_cole_clips.mjs → public/mile14/anim/*.json)
// idle: đứng thở · back: bước lùi (bỏ dời gốc) · terr: Terrified, hai tay giơ che trước ngực · lookL: ngoái qua vai trái · reach: đưa tay phải lên trước
export const COLE_CLIP_NAMES = ["idle", "back", "terr", "lookL", "reach"] as const;
export type ColeClip = (typeof COLE_CLIP_NAMES)[number];
const COLE_CLIPS: Partial<Record<ColeClip, THREE.AnimationClip>> = {};
export type ColeMix = { clip: ColeClip; t: number; w: number }[];
let COLE_MIX: ColeMix | null = null;
export const setColeMix = (m: ColeMix | null) => { COLE_MIX = m; };
// ---- C26–C28: điện thoại trong túi áo ngực phải của Cole (Lot.tsx phState tính trạng thái theo khối PH)
type Reach = { p: V3; f: V3; n: V3; k: number };
export type ColePhoneState = { rise: number; tilt: number; k: number; glow: number; screen: number; jit: number; head: number; thumb: number; t: number; up?: number; grab?: Reach | null; reachR?: Reach | null; turn?: number; hidePocket?: boolean };
let COLE_PHONE: ColePhoneState | null = null;
export const setColePhone = (s: ColePhoneState | null) => { COLE_PHONE = s; };
const PHONE_W = 0.072, PHONE_H = 0.15, PHONE_T = 0.009;
// màn hình cuộc gọi đến: chữ to để người xem kịp đọc trong 1 s
const phoneScreenTex = () => canvasTex(288, 600, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, "#1d2a3a"); g.addColorStop(1, "#0b1018"); c.fillStyle = g; c.fillRect(0, 0, 288, 600);
  c.fillStyle = "#e9eef4"; c.textAlign = "center"; c.font = "bold 50px 'DejaVu Sans', sans-serif"; c.fillText("UNKNOWN", 144, 118);
  c.fillStyle = "#ff6b5e"; c.font = "bold 92px 'DejaVu Sans', sans-serif"; c.fillText("MI 12", 156, 232);
  c.fillStyle = "#9fb0c2"; c.font = "26px 'DejaVu Sans', sans-serif"; c.fillText("incoming call…", 144, 290);
  c.fillStyle = "#d8423a"; c.beginPath(); c.arc(78, 500, 42, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#37b24d"; c.beginPath(); c.arc(210, 500, 42, 0, Math.PI * 2); c.fill();
});
// IK hai đoạn tối giản cho cánh tay phải của Cole (xương Mixamo): vai → khuỷu → cổ tay, rồi hướng bàn tay
const _wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const aimB = (B: THREE.Object3D, C: THREE.Object3D, X: THREE.Vector3) => {
  B.updateWorldMatrix(true, true);
  const v1 = _wp(C).sub(_wp(B)).normalize(), v2 = X.clone().sub(_wp(B)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(v1, v2).multiply(B.getWorldQuaternion(new THREE.Quaternion()));
  B.quaternion.copy(B.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
  B.updateWorldMatrix(false, true);
};
const twistB = (B: THREE.Object3D, C: THREE.Object3D, nLocal: THREE.Vector3, want: THREE.Vector3) => {
  B.updateWorldMatrix(true, true);
  const axis = _wp(C).sub(_wp(B)).normalize(), qb = B.getWorldQuaternion(new THREE.Quaternion());
  const pr = (v: THREE.Vector3) => v.clone().sub(axis.clone().multiplyScalar(v.dot(axis))).normalize();
  const a = pr(nLocal.clone().applyQuaternion(qb)), b = pr(want);
  let ang = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)); if (a.clone().cross(b).dot(axis) < 0) ang = -ang;
  B.quaternion.copy(B.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromAxisAngle(axis, ang).multiply(qb)));
  B.updateWorldMatrix(false, true);
};
// Remy: da thân vẫn còn nguyên dưới áo/quần (file không có mặt nạ) → khi vai, sườn cử động da đâm xuyên ra như áo rách.
// Da nằm trong vòng 3 cm dưới lớp áo/quần (tư thế gốc) bị đẩy lùi vào trong, chỉ da lộ ra ngoài (cổ, tay, mặt) giữ nguyên.
const hideSkinUnderClothes = (r: THREE.Object3D) => {
  const meshes: Record<string, THREE.Mesh> = {};
  r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) meshes[m.name] = m; });
  const body = meshes["Body"], cloth = ["Tops", "Bottoms"].map((n) => meshes[n]).filter(Boolean);
  if (!body || !cloth.length || body.userData.skinHidden) return;
  const bp = body.geometry.attributes.position as THREE.BufferAttribute;
  const bb = new THREE.Box3().setFromBufferAttribute(bp), H = bb.max.y - bb.min.y, R = 0.017 * H, cell = R; // ~3 cm khi người cao 1,8 m
  const grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (const c of cloth) {
    const cp = c.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) { const k = key(cp.getX(i), cp.getY(i), cp.getZ(i)); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(cp.getX(i), cp.getY(i), cp.getZ(i)); }
  }
  const cov = new Uint8Array(bp.count);
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell);
    search: for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const l = grid.get(`${gx + a},${gy + b},${gz + c}`); if (!l) continue;
      for (let j = 0; j < l.length; j += 3) if ((l[j] - x) ** 2 + (l[j + 1] - y) ** 2 + (l[j + 2] - z) ** 2 < R * R) { cov[i] = 1; break search; }
    }
  }
  // không xoá tam giác (mép cổ áo bị răng cưa): đẩy da bị che lùi vào trong 2,5 cm theo pháp tuyến, mép chuyển tiếp mượt
  const nr = body.geometry.attributes.normal as THREE.BufferAttribute, push = 0.006 * H; // ~1 cm: đủ để da không chạm áo, không lộ khe ở nách
  for (let i = 0; i < bp.count; i++) if (cov[i]) bp.setXYZ(i, bp.getX(i) - nr.getX(i) * push, bp.getY(i) - nr.getY(i) * push, bp.getZ(i) - nr.getZ(i) * push);
  bp.needsUpdate = true; body.geometry.computeBoundingSphere(); body.userData.skinHidden = true;
};
const Person: React.FC<{ t: number; src: THREE.Group; hatSrc: THREE.Group }> = ({ t, src, hatSrc }) => {
  const root = useMemo(() => {
    const r = src; // dùng thẳng (clone làm lệch liên kết xương của file Genesis)
    // bỏ đèn/camera đi kèm trong file FBX (làm cháy sáng cả cảnh)
    const extras: THREE.Object3D[] = [];
    r.traverse((o) => { if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) extras.push(o); });
    extras.forEach((o) => o.parent?.remove(o));
    (r as any).animations = src.animations;
    r.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true; 
      // file FBX không kèm ảnh texture → tự gán chất liệu theo tên: da, áo, quần, mắt, mi
      const conv = (old: THREE.Material) => {
        const n = (old.name || "").toLowerCase();
        const pick = (): THREE.MeshPhysicalMaterialParameters => {
          if (/lash|brow/.test(n)) return { color: "#2a1d16", roughness: 0.8, transparent: true, opacity: 0.6, depthWrite: false };
          if (/cornea|eyemoist|tear/.test(n)) return { color: "#ffffff", roughness: 0.02, transparent: true, opacity: 0.08, depthWrite: false };
          if (/sclera/.test(n)) return { color: "#e9e2da", roughness: 0.3 };
          if (/iris|pupil|eye/.test(n)) return { color: "#7e888e", roughness: 0.2 }; // mắt xám nhạt (Cole)
          if (/shirt|top|tank/.test(n)) return { color: "#2f3d2c", roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }; // xanh rêu, ướt
          if (/boxer|pant|short/.test(n)) return { color: "#1e2226", roughness: 0.6 };
          if (/mouth|teeth|tongue|gum/.test(n)) return { color: "#8a4a44", roughness: 0.4 };
          if (/nail/.test(n)) return { color: "#c9a08c", roughness: 0.35 };
          return { color: "#9c6a50", roughness: 0.6 }; // da bậc 2, hơi ướt mưa
        };
        const o2 = old as THREE.MeshPhongMaterial;
        o2.map = shrinkTex(o2.map); o2.normalMap = shrinkTex(o2.normalMap);
        if (SKIN && /body/.test(n) && o2.map) o2.map = skinTex(o2.map);
        const mat = o2.map
          ? new THREE.MeshPhysicalMaterial({ map: o2.map, normalMap: o2.normalMap ?? null, alphaMap: o2.alphaMap ?? null, transparent: !!o2.alphaMap || /hair|lash/.test(n), alphaTest: /hair|lash/.test(n) ? 0.35 : 0, roughness: /hair/.test(n) ? 0.55 : 0.65, side: /hair|lash/.test(n) ? THREE.DoubleSide : THREE.FrontSide })
          : new THREE.MeshPhysicalMaterial(pick());
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        // Cole bí ẩn (29.11): quần áo tối, ướt sẫm → gần như hoà vào bóng đêm
        if (o2.map && /shirt|top|tank/.test(n)) { mat.color.set("#3a3f38"); mat.roughness = 0.8; }
        if (o2.map && /body|hair|head|face/.test(n)) mat.color.set("#7a7470"); // da, tóc sẫm lại: mặt không sáng bật lên trong đêm
        if (o2.map && /boxer|pant|short|bottom|jean|trouser/.test(n)) mat.color.set("#2a2c30");
        if (SKIN && /body/.test(n)) {
          // Skinmaterials.blend: Principled, roughness 0.5, subsurface 0.15 màu đỏ cam → giả bằng sheen đỏ ấm
          Object.assign(mat, { roughness: 0.5, sheen: 0.35, sheenRoughness: 0.6, specularIntensity: 0.5 });
          mat.sheenColor = new THREE.Color("#c24a35");
          if (mat.normalMap) mat.normalScale.set(1.2, 1.2);
        }
        // da thân nằm sát dưới lớp áo/quần: khi khớp vai, sườn cử động da đâm xuyên ra (áo như rách) → áo/quần luôn thắng độ sâu ở khoảng cách vài mm
        if (/shirt|top|tank|boxer|pant|short|bottom|jean|trouser/.test(n)) Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
        mat.name = old.name;
        if (COAT && /top/.test(n)) mat.visible = false; // áo thun nằm dưới áo mưa
        return mat;
      };
      m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
    });
    hideSkinUnderClothes(r);
    // chuẩn hoá: cao 1,68 m, chân chạm đất, tâm ở gốc
    const bb = new THREE.Box3().setFromObject(r);
    const size = bb.getSize(new THREE.Vector3());
    const k = PERSON_H / size.y;
    r.scale.multiplyScalar(k);
    const bb2 = new THREE.Box3().setFromObject(r);
    const c = bb2.getCenter(new THREE.Vector3());
    r.position.sub(new THREE.Vector3(c.x, bb2.min.y, c.z));
    const g = new THREE.Group(); g.add(r);
    const mixer = new THREE.AnimationMixer(r);
    const clip = [...src.animations].sort((a, b) => b.duration - a.duration)[0]; // bỏ "Take 001" rỗng
    const base = clip ? mixer.clipAction(clip) : null; base?.play();
    const acts: Partial<Record<ColeClip, THREE.AnimationAction>> = {};
    // mỗi mảnh lưới (áo, quần, người, mi) có bộ xương riêng trùng tên → giữ tất cả
    const bones: Record<string, THREE.Bone[]> = {};
    r.traverse((o) => { if ((o as THREE.Bone).isBone) (bones[o.name.replace(/^mixamorig\d*:?/, "")] ??= []).push(o as THREE.Bone); });
    const rest = new Map<THREE.Bone, THREE.Quaternion>();
    Object.values(bones).flat().forEach((b) => rest.set(b, b.quaternion.clone()));
    // mũ bucket (bucket-hat.fbx, chủ kênh gửi 26.11.2026) gắn vào xương đầu
    r.updateMatrixWorld(true);
    const headB = (bones["head"] ?? bones["Head"] ?? [])[0];
    if (HAT && headB) {
      const hat = makeHatFbx(hatSrc);
      headB.add(hat);
      const ws = headB.getWorldScale(new THREE.Vector3()).y;
      hat.scale.multiplyScalar(1 / ws);
      hat.position.set(0, HAT_Y / ws, HAT_Z / ws);
    }
    if (COAT) addCoat(bones);
    // C26: bộ xương chính (mảnh lưới có bàn tay) để giải IK tay phải, rồi chép góc sang các bản trùng tên
    const rootOf = (b: THREE.Object3D) => { let o: THREE.Object3D = b; while (o.parent && (o.parent as THREE.Bone).isBone) o = o.parent; return o; };
    const mainRoot = bones["RightHand"] ? rootOf(bones["RightHand"][0]) : null;
    const primary: Record<string, THREE.Bone> = {};
    for (const [n, list] of Object.entries(bones)) primary[n] = list.find((b) => rootOf(b) === mainRoot) ?? list[0];
    r.updateMatrixWorld(true);
    const palmLocal = primary["RightHand"] ? new THREE.Vector3(0, -1, 0).applyQuaternion(primary["RightHand"].getWorldQuaternion(new THREE.Quaternion()).invert()) : new THREE.Vector3();
    const palmLocalL = primary["LeftHand"] ? new THREE.Vector3(0, -1, 0).applyQuaternion(primary["LeftHand"].getWorldQuaternion(new THREE.Quaternion()).invert()) : new THREE.Vector3();
    const screenOn = phoneScreenTex();
    const armBones = Object.entries(bones).filter(([n]) => /^(Right|Left)(Arm|ForeArm|Hand)/.test(n)).flatMap(([, l]) => l);
    const animQ = new Map<THREE.Bone, THREE.Quaternion>(armBones.map((b) => [b, b.quaternion.clone()]));
    const hinge: Record<string, THREE.Vector3> = {}; // trục gập khuỷu trong hệ xương cánh tay trên (lấy từ động tác gốc)
    return { g, mixer, hasAnim: !!src.animations[0], bones, rest, primary, palmLocal, palmLocalL, screenOn, animQ, hinge, base, acts, r };
  }, [src, hatSrc]);
  // đặt lại xương đầu về tư thế gốc trước mỗi khung (động tác không điều khiển xương đầu → phép xoay bên dưới sẽ cộng dồn)
  for (const b of root.bones["Head"] ?? []) b.quaternion.copy(root.rest.get(b)!);
  // tay phải (C26 giải IK + gập ngón): về tư thế gốc trước khi động tác ghi đè, để phép xoay không cộng dồn qua các khung
  // (mixer chỉ ghi lại xương khi giá trị đổi → khôi phục tư thế động tác đã lưu của khung trước, rồi mới setTime)
  for (const [b, q] of root.animQ) b.quaternion.copy(q);
  root.mixer.setTime(ANIM_T ?? (TALK ? talkAnimT(t) : CABIN ? talkAnimT(TALK_DURATION_S) + 0.15 * t : t)); // C20 nối tiếp động tác cuối C19
  if (COLE_MIX && root.base) {
    // trộn động tác thật: mỗi clip một trọng số, thời điểm đặt thẳng (không chạy theo đồng hồ mixer)
    let sum = 0;
    for (const k of COLE_CLIP_NAMES) {
      const m = COLE_MIX.find((x) => x.clip === k), clip = COLE_CLIPS[k];
      if (!clip) continue;
      const a = (root.acts[k] ??= root.mixer.clipAction(clip));
      if (!m || m.w <= 0) { a.enabled = false; continue; }
      a.enabled = true; a.play(); a.setEffectiveWeight(m.w); a.time = THREE.MathUtils.clamp(m.t, 0, clip.duration - 1e-3); sum += m.w;
    }
    root.base.setEffectiveWeight(Math.max(0, 1 - sum)); root.base.enabled = sum < 1;
    root.mixer.update(0);
  } else if (root.base) { root.base.enabled = true; root.base.setEffectiveWeight(1); for (const a of Object.values(root.acts)) if (a) a.enabled = false; }
  if (TALK || CABIN) {
    // C19: hất cằm về phía xe (đầu quay trái + ngẩng nhẹ rồi về)
    const nod = CABIN ? 0 : smooth(t, 6.6, 7.2) * (1 - smooth(t, 8.3, 8.8));
    for (const b of root.bones["Head"] ?? []) b.rotateX(HEAD_UP + 0.1 * nod); // động tác gốc ngửa đầu ở đoạn này → kéo cằm xuống
  }
  if (POSE_OVERRIDE) {
    // động tác trong file đứng yên ở chữ A: tự hạ tay từ tư thế chữ A xuống buông dọc người, khuỷu hơi gập, thở nhẹ
    const B = root.bones, R = root.rest;
    const set = (name: string, x: number, y: number, z: number) => {
      const key = B[name] ? name : Object.keys(B).find((k) => k.toLowerCase().endsWith(name.toLowerCase()));
      if (!key) return;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
      for (const b of B[key]) b.quaternion.copy(R.get(b)!).multiply(q);
    };
    const br = 0.02 * Math.sin(t * 1.9);
    // xương kiểu Genesis 8 (lShldrBend…) hoặc Mixamo (LeftArm…)
    for (const [l, r] of [["lShldrBend", "rShldrBend"], ["LeftArm", "RightArm"]]) { set(l, 0, 0, -ARM_DOWN - br); set(r, 0, 0, ARM_DOWN + br); }
    for (const [l, r] of [["lForearmBend", "rForearmBend"], ["LeftForeArm", "RightForeArm"]]) { set(l, 0, -0.25, 0); set(r, 0, 0.25, 0); }
    set("chestUpper", br * 0.5, 0, 0); set("Spine1", br * 0.5, 0, 0);
    set("head", -0.05, 0.08 * Math.sin(t * 0.6), 0); set("Head", -0.05, 0.08 * Math.sin(t * 0.6), 0);
  }
  const breathe = root.hasAnim ? 1 : 1 + 0.004 * Math.sin(t * 1.9);
  // ---- C26–C28: điện thoại (hệ cục bộ của Cole: +z mặt trước, −x bên phải của Cole, gốc ở chân)
  for (const [b, q] of root.animQ) q.copy(b.quaternion); // tư thế động tác của khung này
  const ph = COLE_PHONE;
  let phoneM: THREE.Matrix4 | null = null, pocketM: THREE.Matrix4 | null = null;
  if (ph) {
    const Pb = root.primary, g = root.g;
    for (const b of root.bones["Head"] ?? []) { b.rotateX(ph.head); if (ph.turn) b.rotateY(ph.turn); } // liếc xuống túi áo / quay đầu nhìn ra đường
    g.updateMatrixWorld(true);
    const toL = (v: THREE.Vector3) => g.worldToLocal(v.clone()), toW = (v: THREE.Vector3) => g.localToWorld(v.clone());
    const sp = toL(_wp(Pb["Spine2"] ?? Pb["Spine1"]));
    // túi áo ngực phải: trước ngực 11 cm, lệch phải 9 cm
    const sh = Pb["RightArm"] ? toL(_wp(Pb["RightArm"])) : sp.clone().add(new THREE.Vector3(-0.18, 0.1, 0));
    const pocket = new THREE.Vector3(-0.09, sh.y - 0.17, sp.z + 0.115); // tâm túi thấp hơn khớp vai 17 cm
    pocketM = new THREE.Matrix4().makeTranslation(pocket.x, pocket.y - 0.02, pocket.z + 0.004);
    const jit = ph.jit * Math.sin(ph.t * 190);
    const c = pocket.clone().add(new THREE.Vector3(jit, ph.rise + 0.02, 0.012 * (ph.tilt / deg(16))));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-ph.tilt, 0, 0)); // đáy hơi chìa ra, màn hình ngửa lên ~16°
    phoneM = new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1));
    const gq = g.getWorldQuaternion(new THREE.Quaternion());
    const Lw = (a: THREE.Object3D, b: THREE.Object3D) => _wp(a).distanceTo(_wp(b));
    // điểm hệ cảnh (Scene.tsx) → hệ cục bộ Cole (nghịch đảo của nhóm bọc: vị trí COLE_AT, quay COLE_YAW)
    const at = new THREE.Vector3(...(COLE_AT ?? COLE_POS)), yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(COLE_AT ? COLE_YAW : 0));
    const sceneToCole = (v: V3) => new THREE.Vector3(...v).sub(at).applyQuaternion(yawQ);
    const sceneDirCole = (v: V3) => new THREE.Vector3(...v).applyQuaternion(yawQ).normalize();
    type Tgt = { w: THREE.Vector3; f: THREE.Vector3; n: THREE.Vector3; pole: THREE.Vector3; curl: number; thumb: number };
    const mixT = (a: Tgt, b: Tgt, k: number): Tgt => k <= 0 ? a : k >= 1 ? b : ({
      w: a.w.clone().lerp(b.w, k), f: a.f.clone().lerp(b.f, k).normalize(), n: a.n.clone().lerp(b.n, k).normalize(),
      pole: a.pole.clone().lerp(b.pole, k).normalize(), curl: lerp(a.curl, b.curl, k), thumb: lerp(a.thumb, b.thumb, k),
    });
    const solveSide = (side: "Right" | "Left", T0: Tgt, ikW = 1) => {
      if (ikW <= 0) return;
      const arm = Pb[side + "Arm"], fore = Pb[side + "ForeArm"], hand = Pb[side + "Hand"], mid = Pb[side + "HandMiddle1"];
      if (!arm || !fore || !hand || !mid) return;
      const clav = Pb[side + "Shoulder"];
      const chain = [...(clav ? [clav] : []), arm, fore, hand, ...["Index", "Middle", "Ring", "Pinky", "Thumb"].flatMap((f) => [1, 2, 3].map((k) => Pb[`${side}Hand${f}${k}`]).filter(Boolean))];
      const q0 = chain.map((b) => b.quaternion.clone());
      // trục gập khuỷu thật của xương này (từ động tác gốc, khuỷu hơi co) → giữ khuỷu gập đúng bản lề, da không bị xoắn
      {
        const A = _wp(arm), F = _wp(fore), H = _wp(hand), h = F.clone().sub(A).cross(H.clone().sub(F));
        if (h.length() > 0.004) root.hinge[side] = h.normalize().applyQuaternion(arm.getWorldQuaternion(new THREE.Quaternion()).invert());
      }
      // tay càng cao thì xương đòn càng nhấc lên (vai nhún theo), tối đa ~11°
      const sY = (side === "Right" ? sh : shL).y, lift = THREE.MathUtils.clamp((T0.w.y - (sY - 0.32)) / 0.4, 0, 1);
      if (clav && lift > 0) {
        const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(gq), qc = new THREE.Quaternion().setFromAxisAngle(fw, (side === "Right" ? -1 : 1) * 0.2 * lift);
        const wq = qc.multiply(clav.getWorldQuaternion(new THREE.Quaternion()));
        clav.quaternion.copy(clav.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(wq)); clav.updateWorldMatrix(false, true);
      }
      const S = _wp(arm), T = toW(T0.w), a = Lw(arm, fore), b = Lw(fore, hand);
      const dv = T.clone().sub(S), d = THREE.MathUtils.clamp(dv.length(), 0.05, (a + b) * 0.999), u = dv.normalize();
      const pole = T0.pole.clone().applyQuaternion(gq);
      const cosA = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
      const pp = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
      const elbow = S.clone().add(u.clone().multiplyScalar(a * cosA)).add(pp.multiplyScalar(a * Math.sqrt(1 - cosA * cosA)));
      const wrist = S.clone().add(u.clone().multiplyScalar(d));
      aimB(arm, fore, elbow);
      if (root.hinge[side]) { const want = elbow.clone().sub(S).cross(wrist.clone().sub(elbow)); if (want.length() > 1e-4) twistB(arm, fore, root.hinge[side], want.normalize()); }
      aimB(fore, hand, wrist);
      aimB(hand, mid, _wp(hand).add(T0.f.clone().applyQuaternion(gq)));
      twistB(hand, mid, side === "Right" ? root.palmLocal : root.palmLocalL, T0.n.clone().applyQuaternion(gq));
      { // chia đôi độ xoay cổ tay sang cẳng tay (sấp/ngửa cẳng tay thật), cổ tay không bị vặn như giấy gói kẹo
        const r = hand.quaternion, ang = 2 * Math.atan2(r.y, r.w), Wh = hand.getWorldQuaternion(new THREE.Quaternion());
        fore.rotateY(ang * 0.55); fore.updateWorldMatrix(false, false);
        hand.quaternion.copy(fore.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Wh)); hand.updateWorldMatrix(false, true);
      }
      const fs = side === "Right" ? PH_FSIGN : PH_FSIGN_L, ts = side === "Right" ? PH_TSIGN : PH_TSIGN_L;
      const spread: Record<string, number> = { Index: 0.75, Middle: 1, Ring: 1.2, Pinky: 1.4 }; // ngón út co nhiều hơn ngón trỏ, như tay thật
      for (const f of ["Index", "Middle", "Ring", "Pinky"]) for (let k = 1; k <= 3; k++) Pb[`${side}Hand${f}${k}`]?.rotateX(fs * T0.curl * spread[f] * (k === 1 ? 0.75 : 1));
      for (let k = 1; k <= 3; k++) Pb[`${side}HandThumb${k}`]?.rotateZ(ts * T0.thumb);
      const wIn = Math.min(1, ph.t / 0.3) * ikW; // 0,3 s đầu C26 (Cole còn ngoài khung) trộn từ động tác sang IK; có động tác thật thì IK chỉ bật khi tay nhắm vật
      chain.forEach((bn, i) => bn.quaternion.copy(q0[i].clone().slerp(bn.quaternion.clone(), wIn)));
    };
    const shL = Pb["LeftArm"] ? toL(_wp(Pb["LeftArm"])) : sh.clone().setX(-sh.x);
    // tay buông cạnh đùi (cả C26 về sau đều giải IK, khỏi lẫn cử chỉ của động tác "Talking")
    const hangT = (sx: number, s0: THREE.Vector3): Tgt => ({ w: new THREE.Vector3(s0.x + 0.03 * sx, s0.y - 0.48, s0.z + 0.05), f: new THREE.Vector3(-0.05 * sx, -1, 0.08).normalize(), n: new THREE.Vector3(-sx, 0, 0), pole: new THREE.Vector3(0.25 * sx, 0, -1).normalize(), curl: 0.2, thumb: -0.15 });
    // C35 "Back off!": hai bàn tay giơ trước ngực (thấp hơn vai 14 cm), khuỷu khép xuống cạnh sườn, lòng bàn tay hướng về phía tôi, ngón hơi co
    const upT = (sx: number, s0: THREE.Vector3): Tgt => ({ w: new THREE.Vector3(s0.x + 0.03 * sx, s0.y - 0.14, s0.z + 0.3), f: new THREE.Vector3(0.12 * sx, 1, 0.3).normalize(), n: new THREE.Vector3(0.1 * sx, -0.25, 1).normalize(), pole: new THREE.Vector3(0.45 * sx, -1, -0.35).normalize(), curl: 0.22, thumb: -0.2 });
    const reachT = (r: { p: V3; f: V3; n: V3 }, sx: number, curl: number): Tgt => {
      const f = sceneDirCole(r.f), n = sceneDirCole(r.n);
      const L = Pb[(sx < 0 ? "Right" : "Left") + "Hand"] && Pb[(sx < 0 ? "Right" : "Left") + "HandMiddle1"] ? Lw(Pb[(sx < 0 ? "Right" : "Left") + "Hand"], Pb[(sx < 0 ? "Right" : "Left") + "HandMiddle1"]) * 1.9 : 0.18;
      return { w: sceneToCole(r.p).sub(f.clone().multiplyScalar(L * 0.45)).sub(n.clone().multiplyScalar(0.015)), f, n, pole: new THREE.Vector3(0.7 * sx, -0.7, -0.2).normalize(), curl, thumb: 0.3 };
    };
    // TAY PHẢI: buông → điện thoại (C26) → giơ lên (C35) → đưa lên cạnh radio trên vai tôi (C44)
    {
      const side = new THREE.Vector3(-PHONE_W / 2 - 0.018, -0.04, -0.006).applyMatrix4(phoneM);
      const fDir = new THREE.Vector3(0.2, 1, -0.15).normalize(), palm = new THREE.Vector3(1, 0, -0.15).normalize();
      const handLen = Pb["RightHand"] && Pb["RightHandMiddle1"] ? Lw(Pb["RightHand"], Pb["RightHandMiddle1"]) * 1.9 : 0.18;
      const phoneT: Tgt = { w: side.clone().sub(fDir.clone().multiplyScalar(handLen * 0.45)), f: fDir, n: palm, pole: new THREE.Vector3(-0.6, -0.8, -0.25).normalize(), curl: 0.6, thumb: -0.15 + 0.55 * ph.thumb };
      let T = mixT(hangT(-1, sh), phoneT, ph.k);
      T.w.add(new THREE.Vector3(-0.05, 0, 0.1).multiplyScalar(Math.sin(Math.PI * ph.k))); // vòng ra trước, không xuyên thân
      T = mixT(T, upT(-1, sh), ph.up ?? 0);
      if (ph.reachR && ph.reachR.k > 0) T = mixT(T, reachT(ph.reachR, -1, 0.35), ph.reachR.k);
      solveSide("Right", T, COLE_MIX ? Math.max(ph.k, ph.reachR?.k ?? 0) : 1);
    }
    // TAY TRÁI: buông → giơ lên (C35) → chộp cổ tay trái tôi (C37–C46, phía gần xe)
    {
      let T = mixT(hangT(1, shL), upT(1, shL), ph.up ?? 0);
      if (ph.grab && ph.grab.k > 0) T = mixT(T, reachT(ph.grab, 1, 0.95), ph.grab.k); // C37: chộp cổ tay tôi
      solveSide("Left", T, COLE_MIX ? (ph.grab?.k ?? 0) : 1);
    }
    // xương trùng tên của áo/quần: bản Hips trùng là CON của Hips chính (vị trí 0) → giữ đơn vị, không nhân đôi phép xoay hông
    for (const [n, list] of Object.entries(root.bones)) for (const b of list) if (b !== Pb[n]) { if (b.parent?.name === b.name) b.quaternion.identity(); else b.quaternion.copy(Pb[n].quaternion); }
  }
  return (
    <group position={COLE_AT ?? COLE_POS} rotation={[0, COLE_AT ? COLE_YAW : Math.atan2(1.1 - COLE_POS[0], 3.4 - COLE_POS[2]) + PERSON_YAW, 0]} scale={[1, breathe, 1]}>
      <primitive object={root.g} />
      {ph && phoneM && pocketM && !ph.hidePocket && <>
        {/* túi áo ngực (vải áo, đặc) */}
        <group matrixAutoUpdate={false} matrix={pocketM}>
          <mesh position={[0, 0, 0]}><boxGeometry args={[0.105, 0.115, 0.004]} /><meshStandardMaterial color="#2b2e2a" roughness={0.9} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.053, 0.003]}><boxGeometry args={[0.108, 0.01, 0.003]} /><meshStandardMaterial color="#242723" roughness={0.9} /></mesh>
          {/* ánh màn hình hắt qua vải khi máy rung trong túi */}
          {ph.glow > 0 && ph.rise < 0.02 && <mesh position={[0, 0.0, 0.0045]}><planeGeometry args={[0.085, 0.1]} /><meshBasicMaterial color="#9fc4ff" transparent opacity={0.7 * ph.glow} depthWrite={false} toneMapped={false} /></mesh>}
        </group>
        {ph.glow > 0 && <pointLight position={[pocketM.elements[12], pocketM.elements[13] + 0.05, pocketM.elements[14] + 0.08]} color="#a9c8ff" intensity={0.35 * ph.glow * (ph.rise < 0.02 ? 1 : 0) + 0.18 * ph.screen * Math.min(1, ph.rise / 0.05)} distance={0.45} decay={2} />}
        {/* điện thoại: thân đen đặc, màn hình là mặt trước (+z); đã cất hẳn vào túi thì không vẽ (khỏi lòi ra khi Cole cúi người) */}
        <group matrixAutoUpdate={false} matrix={phoneM} visible={ph.k > 0.01 || ph.rise > -0.02}>
          <mesh><boxGeometry args={[PHONE_W, PHONE_H, PHONE_T]} /><meshStandardMaterial color="#121417" roughness={0.4} metalness={0.3} /></mesh>
          <mesh position={[0, 0, PHONE_T / 2 + 0.0006]}><planeGeometry args={[PHONE_W - 0.006, PHONE_H - 0.008]} />
            {ph.screen > 0 ? <meshBasicMaterial map={root.screenOn} toneMapped={false} /> : <meshStandardMaterial color="#050608" roughness={0.1} metalness={0.2} />}
          </mesh>
        </group>
      </>}
    </group>
  );
};
let PERSON_YAW = 0;
const PH_FSIGN = 1, PH_TSIGN = 1; // dấu gập ngón / ngón cái tay phải Cole (chỉnh theo ảnh thử)
const PH_FSIGN_L = 1, PH_TSIGN_L = -1; // tay trái (xương trái lật gương)
let ARM_DOWN = 0.72;
let HAT_Y = 0.12; // đáy vành mũ, trên xương đầu
let HAT_Z = 0.01;
const HAT_W = 0.27; // m, rộng vành mũ
const POSE_OVERRIDE = false;
const ANIM_T: number | null = null; // chạy động tác Standing Idle theo thời gian // chỉnh nếu mô hình gốc không nhìn theo +z


// ---------------------------------------------------------------- Áo mưa của Cole (dựng bằng code, gắn vào xương)
// Mỗi mảnh áo là một ống thon gắn vào một xương và hướng về xương con → đi theo mọi động tác.
// Màu theo sổ tay: xanh rêu đậm #2f3d2c, ướt (clearcoat), lưng có chữ SHERIFF phản quang trơn (không huy hiệu thật).
const COAT = false; // chủ kênh 26.11: bỏ áo mưa dựng bằng code
const coatMat = () => new THREE.MeshPhysicalMaterial({ color: "#2f3d2c", roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
const sheriffTex = () => {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 128;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 512, 128);
  c.fillStyle = "#c8ccd0"; c.font = "bold 92px 'DejaVu Sans', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("SHERIFF", 256, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const addCoat = (bones: Record<string, THREE.Bone[]>) => {
  const B = (n: string) => (bones[n] ?? [])[0];
  const mat = coatMat();
  // ống từ xương a tới xương b (b là con/cháu của a), bán kính tính bằng mét thế giới
  const tube = (aName: string, bName: string, r0: number, r1: number, opt: { ex?: number; ez?: number; extend?: number; startBack?: number } = {}) => {
    const a = B(aName), bb = B(bName); if (!a || !bb) return null;
    a.updateMatrixWorld(true);
    const ws = a.getWorldScale(new THREE.Vector3()).y;
    const pa = a.getWorldPosition(new THREE.Vector3()), pb = bb.getWorldPosition(new THREE.Vector3());
    const local = a.worldToLocal(pb.clone()); // điểm cuối trong hệ toạ độ xương a
    const lenLocal = local.length() * (1 + (opt.extend ?? 0));
    const dir = local.clone().normalize();
    const geo = new THREE.CylinderGeometry(r1 / ws, r0 / ws, lenLocal, 28, 1, true);
    geo.translate(0, lenLocal / 2 - (opt.startBack ?? 0) / ws, 0);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true;
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    m.scale.set(opt.ex ?? 1, 1, opt.ez ?? 1);
    a.add(m);
    void pa;
    return m;
  };
  // thân: hông → ngực → cổ
  tube("Spine", "Spine2", 0.2, 0.215, { ex: 0.98, ez: 0.86, startBack: 0.06 });
  tube("Spine2", "Neck", 0.215, 0.21, { ex: 1.0, ez: 0.86, extend: -0.3, startBack: 0.04 });
  // ách vai: khối bầu dục phủ hai vai và nối liền với cổ áo
  const sp2 = B("Spine2"), nk = B("Neck");
  if (sp2 && nk) {
    const ws = sp2.getWorldScale(new THREE.Vector3()).y;
    const top = sp2.worldToLocal(nk.getWorldPosition(new THREE.Vector3()));
    const yoke = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
    yoke.scale.set(0.245 / ws, 0.13 / ws, 0.165 / ws);
    yoke.position.copy(top).multiplyScalar(0.72);
    sp2.add(yoke);
  }
  // vai: từ xương vai tới cánh tay
  // vai tròn: khớp cầu ở đầu cánh tay
  for (const n of ["LeftArm", "RightArm"]) { const b = B(n); if (b) { const ws = b.getWorldScale(new THREE.Vector3()).y; const sph = new THREE.Mesh(new THREE.SphereGeometry(0.082 / ws, 24, 16), mat); b.add(sph); } }
  // tay áo dài tới cổ tay
  tube("LeftArm", "LeftForeArm", 0.072, 0.064, { extend: 0.06 });
  tube("RightArm", "RightForeArm", 0.072, 0.064, { extend: 0.06 });
  tube("LeftForeArm", "LeftHand", 0.064, 0.058, { extend: -0.04 });
  tube("RightForeArm", "RightHand", 0.064, 0.058, { extend: -0.04 });
  // cổ áo dựng
  tube("Neck", "Head", 0.085, 0.095, { extend: -0.35, ez: 0.9 });
  // vạt áo: từ hông loe xuống ngang gối (gắn vào Hips, chiều theo đường hông → gối trung bình)
  const hips = B("Hips"), lk = B("LeftLeg"), rk = B("RightLeg");
  if (hips && lk && rk) {
    hips.updateMatrixWorld(true);
    const ws = hips.getWorldScale(new THREE.Vector3()).y;
    const knee = lk.getWorldPosition(new THREE.Vector3()).add(rk.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    const local = hips.worldToLocal(knee.clone());
    const len = local.length() * 1.05;
    const geo = new THREE.CylinderGeometry(0.2 / ws, 0.26 / ws, len, 40, 1, true);
    geo.translate(0, -len / 2 + 0.06 / ws, 0);
    const skirt = new THREE.Mesh(geo, mat); skirt.castShadow = true;
    skirt.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), local.clone().normalize());
    skirt.scale.set(0.98, 1, 0.86);
    hips.add(skirt);
  }
  // chữ SHERIFF trên lưng (Spine2, phía sau = -z)
  const sp = B("Spine2");
  if (sp) {
    const ws = sp.getWorldScale(new THREE.Vector3()).y;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.3 / ws, 0.075 / ws), new THREE.MeshStandardMaterial({ map: sheriffTex(), transparent: true, roughness: 0.3, metalness: 0.6, emissive: "#30343a" }));
    plane.position.set(0, 0.06 / ws, -0.19 / ws);
    plane.rotation.y = Math.PI;
    sp.add(plane);
  }
};

// WebGL phần mềm (render trên cloud) hết bộ nhớ với ảnh 4K của người + cây hàng triệu tam giác → ảnh bị tráo.
// Thu nhỏ mọi ảnh texture về tối đa 1024 px.
export const shrinkTex = (tx: THREE.Texture | null | undefined, max = 1024) => {
  if (!tx) return null;
  const img = tx.image as HTMLImageElement | ImageBitmap | undefined;
  if (!img || !img.width || (img.width <= max && img.height <= max)) return tx;
  const k = max / Math.max(img.width, img.height);
  const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext("2d")!.drawImage(img as CanvasImageSource, 0, 0, cv.width, cv.height);
  const out = new THREE.CanvasTexture(cv);
  out.colorSpace = tx.colorSpace; out.wrapS = tx.wrapS; out.wrapT = tx.wrapT; out.flipY = tx.flipY;
  out.repeat.copy(tx.repeat); out.offset.copy(tx.offset);
  return out;
};

// ---------------------------------------------------------------- Màu da (Skinmaterials.blend, chủ kênh gửi 26.11.2026)
// File Blender là shader thủ tục: RGB gốc (tuyến tính) 0.442, 0.177, 0.091 ≈ #b37555 (da ngăm vừa),
// đốm nhiễu đỏ nâu (ColorRamp 0.27–0.49), subsurface 0.15. Áp lên ảnh da của nhân vật:
// giữ độ sáng tối (mắt, môi, nếp nhăn) nhưng đổi sắc da sang tông của file + đốm nhiễu nhẹ.
const SKIN = true;
const SKIN_RGB = [0xb3, 0x75, 0x55];
const skinCache = new Map<string, THREE.Texture>();
export const skinTex = (tx: THREE.Texture) => {
  const hit = skinCache.get(tx.uuid); if (hit) return hit;
  const img = tx.image as CanvasImageSource & { width: number; height: number };
  const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
  const c = cv.getContext("2d")!; c.drawImage(img, 0, 0);
  const id = c.getImageData(0, 0, cv.width, cv.height), px = id.data;
  const lum = (i: number) => 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  // độ sáng trung bình của vùng da (pixel ấm: đỏ > xanh dương)
  let sum = 0, cnt = 0;
  for (let i = 0; i < px.length; i += 16) if (px[i] > px[i + 2] + 10 && px[i] > 60) { sum += lum(i); cnt++; }
  const mean = cnt ? sum / cnt : 150;
  const W = cv.width;
  for (let i = 0; i < px.length; i += 4) {
    if (!(px[i] > px[i + 2] + 4)) continue; // chỉ pixel da (ấm), bỏ qua mắt trắng, răng, tóc xám
    const k = lum(i) / mean;
    const x = (i / 4) % W, y = Math.floor(i / 4 / W);
    const blot = 1 + 0.06 * (Math.sin(x * 0.045 + Math.sin(y * 0.031) * 3) * Math.sin(y * 0.052 + Math.cos(x * 0.023) * 2)); // đốm nhiễu
    for (let ch = 0; ch < 3; ch++) px[i + ch] = Math.min(255, 0.25 * px[i + ch] + 0.75 * SKIN_RGB[ch] * k * blot * (ch === 0 ? 1.02 : 1));
  }
  c.putImageData(id, 0, 0);
  const out = new THREE.CanvasTexture(cv);
  out.colorSpace = THREE.SRGBColorSpace; out.wrapS = tx.wrapS; out.wrapT = tx.wrapT; out.flipY = tx.flipY;
  skinCache.set(tx.uuid, out);
  return out;
};

// ---------------------------------------------------------------- Mô hình FBX chủ kênh gửi 26.11.2026 (thư viện: /mnt/project-files/models/)
// chuyển chất liệu Phong của FBX sang PBR, giữ ảnh màu / alpha / normal nếu có
const toPbr = (old: THREE.Material, extra: THREE.MeshPhysicalMaterialParameters = {}) => {
  const o = old as THREE.MeshPhongMaterial;
  const m = new THREE.MeshPhysicalMaterial({ map: o.map ?? null, alphaMap: o.alphaMap ?? null, normalMap: o.normalMap ?? null, roughness: 0.7, ...extra });
  if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
  m.name = old.name;
  return m;
};
const fitObject = (g: THREE.Object3D, axis: "x" | "y" | "z", size: number) => {
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g);
  const k = size / bb.getSize(new THREE.Vector3())[axis];
  g.scale.multiplyScalar(k);
  g.updateMatrixWorld(true);
  const bb2 = new THREE.Box3().setFromObject(g);
  const c = bb2.getCenter(new THREE.Vector3());
  g.position.sub(new THREE.Vector3(c.x, bb2.min.y, c.z));
  const wrap = new THREE.Group(); wrap.add(g); return wrap;
};
export const stripExtras = (g: THREE.Object3D) => {
  const ex: THREE.Object3D[] = [];
  g.traverse((o) => { if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) ex.push(o); });
  ex.forEach((o) => o.parent?.remove(o));
};

// mũ bucket: file không nhúng ảnh màu → vải bạt nâu ô liu, ướt mưa
const makeHatFbx = (src: THREE.Group) => {
  const g = src.clone(true);
  stripExtras(g);
  const cloth = new THREE.MeshPhysicalMaterial({ color: "#3a3628", roughness: 0.7, clearcoat: 0.2, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = cloth; m.castShadow = true; } });
  return fitObject(g, "x", HAT_W); // đáy vành mũ ở gốc toạ độ
};

// ô tô xanh cũ (ô-to-xanh-cu.fbx): chất liệu 3ds Max không đọc được màu → gán lại theo số chất liệu
const CAR_LEN = 4.45; // m
// ô cửa ghế phụ phía trước (toạ độ cục bộ xe, đo từ car.fbx): mặt ngoài cửa x = -0.864, mép trên cửa (bậu kính) y ≈ 1.0, kính ở x ≈ -0.78, khung kính trên y ≈ 1.44
export const PASS_WIN = { doorX: -0.864, glassX: -0.6, sill: 1.0, top: 1.44, z0: -1.3, z1: 1.0 }; // kính trước + sau bên phụ đều hạ (C37 với vào ghế sau)
let TRUCK_GLASS: THREE.MeshPhysicalMaterial | null = null;
// cửa trước ghế phụ (bên −x) tách khỏi thân xe để mở được (29.11): hộp cửa đối xứng với cửa lái của car.fbx cũ (C08b), bản lề phía trước
export const PASS_DOOR = { x0: -1.3, x1: -0.6, y0: 0.45, y1: 1.45, z0: -0.12, z1: 1.13, hx: -0.83, hz: 1.1 };
let DOOR_ANG = 0;
export const setTruckDoor = (a: number) => { DOOR_ANG = a; };
// C33: bán tải tự rú còi, nháy đèn pha (k 0…1)
let TRUCK_FLASH = 0;
export const setTruckFlash = (k: number) => { TRUCK_FLASH = k; };
// ma trận cửa (hệ cục bộ xe): quay quanh bản lề đứng, mép sau văng ra phía −x
export const passDoorM = (a: number) => new THREE.Matrix4().makeTranslation(PASS_DOOR.hx, 0, PASS_DOOR.hz).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(-PASS_DOOR.hx, 0, -PASS_DOOR.hz));
// QUY TẮC VẬT THỂ ĐẶC (chủ kênh 29.11.2026): vỏ xe, cửa, tường, bàn, tay nắm, đồ cầm tay luôn đặc và hiện cả 2 mặt.
// Chỉ kính/đèn (danh sách keep) được trong suốt. Báo lỗi nếu có scale âm (lật pháp tuyến) và bật lại mesh bị ẩn.
const solidMat = (m: THREE.Material) => { const c = m.clone(); c.transparent = false; c.opacity = 1; c.depthWrite = true; c.side = THREE.DoubleSide; return c; };
export const solidify = (root: THREE.Object3D, keep: (m: THREE.Material) => boolean = () => false) => {
  const cache = new Map<THREE.Material, THREE.Material>();
  const conv = (m: THREE.Material) => { if (keep(m)) return m; if (!cache.has(m)) cache.set(m, solidMat(m)); return cache.get(m)!; };
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.visible) { console.warn(`SOLID: ${root.name}>${o.name} đang ẩn → bật lại`); o.visible = true; }
    if (o.matrixWorld.determinant() < 0) console.warn(`SOLID: ${root.name}>${o.name} có scale âm (mặt bị lật) – đã dùng DoubleSide`);
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
  });
};
const carMats = () => {
  const paint = new THREE.MeshPhysicalMaterial({ color: "#3f7487", metalness: 0.45, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.12 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#b4b8bd", metalness: 1, roughness: 0.22 });
  const black = new THREE.MeshStandardMaterial({ color: "#0e0f10", roughness: 0.55, metalness: 0.2 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#0a0d10", roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: CABIN ? 0.16 : WALK ? 0.3 : 0.6, depthWrite: !CABIN && !WALK });
  TRUCK_GLASS = glass;
  const lamp = new THREE.MeshBasicMaterial({ color: "#fff3dc", toneMapped: false });
  const amber = new THREE.MeshStandardMaterial({ color: "#c07a20", emissive: "#5a2c00", roughness: 0.3 });
  const red = new THREE.MeshStandardMaterial({ color: "#6a0a0a", emissive: "#ff1a1a", emissiveIntensity: 1.6, roughness: 0.3 });
  const byName: Record<string, THREE.Material> = {
    "Material #25": paint, "Material #36": chrome, "Material #26": chrome, "Material #37": chrome, "Material #28": chrome,
    "Material #29": black, "Material #30": black, "Material #32": chrome, "Material #27": rubber,
    "Material #38": glass, "Material #31": glass, "Material #40": lamp, "Material #35": lamp, "Material #34": lamp,
    "Material #33": amber, "Material #39": red,
  };
  return (old: THREE.Material) => byName[old.name] ?? (/licanse/.test(old.name) ? toPbr(old, { roughness: 0.4, color: "#d8d8d8" }) : paint);
};
const CarModel: React.FC<{ t: number; src: THREE.Group }> = ({ t, src }) => {
  const glow = useGlow();
  const car = useMemo(() => {
    const g = src; stripExtras(g);
    const conv = carMats();
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material); });
    const w = fitObject(g, "z", CAR_LEN);
    solidify(w, (m) => m === TRUCK_GLASS || m.type === "MeshBasicMaterial" || /glass/i.test(m.name));
    w.name = "TRUCK_BODY"; // Lot.tsx xchk: kiểm tra tay/đèn/sổ cắt vào thân xe
    // cửa kính ghế phụ phía trước hạ xuống hết (29.11: tay với vào lấy sổ qua ô cửa, không xuyên kính): bỏ tam giác kính trong vùng ô cửa
    w.updateMatrixWorld(true);
    w.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const geo = m.geometry, pos = geo.attributes.position, mats = ([] as THREE.Material[]).concat(m.material);
      if (!geo.index) geo.setIndex([...Array(pos.count).keys()]);
      const groups = geo.groups.length ? geo.groups : [{ start: 0, count: geo.index!.count, materialIndex: 0 }];
      const idx = geo.index!, v = new THREE.Vector3();
      for (const gr of groups) {
        const glassy = /glass/i.test(m.name) || (mats[gr.materialIndex ?? 0] as THREE.MeshPhysicalMaterial)?.transparent === true;
        if (!glassy || mats[gr.materialIndex ?? 0].name === "lamp") continue;
        for (let i = gr.start; i < gr.start + gr.count; i += 3) {
          const cen = new THREE.Vector3();
          for (let j = 0; j < 3; j++) cen.add(v.fromBufferAttribute(pos, idx.getX(i + j)).applyMatrix4(m.matrixWorld));
          cen.multiplyScalar(1 / 3); // trọng tâm tam giác trong ô cửa (kính là vài tam giác lớn)
          const inWin = cen.x < (cen.z < -0.42 ? -0.4 : PASS_WIN.glassX) && cen.y > PASS_WIN.sill - 0.05 && cen.z > PASS_WIN.z0 && cen.z < PASS_WIN.z1; // kính cửa sau cong vào trong hơn
          if (inWin) { idx.setX(i, idx.getX(i + 2)); idx.setX(i + 1, idx.getX(i + 2)); } // tam giác suy biến = biến mất
        }
      }
      idx.needsUpdate = true;
    });
    // tách cửa ghế phụ: tam giác có trọng tâm trong hộp cửa → bản sao "TRUCK_DOOR", phần còn lại ở thân xe
    {
      const door = w.clone(true); door.name = "TRUCK_DOOR";
      const bm: THREE.Mesh[] = [], dm: THREE.Mesh[] = [];
      w.traverse((o) => { if ((o as THREE.Mesh).isMesh) bm.push(o as THREE.Mesh); });
      door.traverse((o) => { if ((o as THREE.Mesh).isMesh) dm.push(o as THREE.Mesh); });
      const cn = new THREE.Vector3(0, -0.27, -0.47).normalize(), P0 = new THREE.Vector3(0, 1.47, 0.86), D = PASS_DOOR;
      const inDoor = (c: THREE.Vector3) => c.x > D.x0 && c.x < D.x1 && c.y > D.y0 && c.y < D.y1 && c.z > D.z0 && c.z < D.z1 && cn.dot(c.clone().sub(P0)) >= 0;
      const v = new THREE.Vector3();
      bm.forEach((m, i) => {
        const geo = m.geometry, pos = geo.attributes.position;
        if (!geo.index) geo.setIndex([...Array(pos.count).keys()]);
        const dg = geo.clone(); dm[i].geometry = dg;
        const ib = geo.index!, id = dg.index!;
        for (let k = 0; k + 2 < ib.count; k += 3) {
          const c = new THREE.Vector3();
          for (let j = 0; j < 3; j++) c.add(v.fromBufferAttribute(pos, ib.getX(k + j)).applyMatrix4(m.matrixWorld));
          const tgt = inDoor(c.multiplyScalar(1 / 3)) ? ib : id; // làm suy biến ở bản kia
          tgt.setX(k, tgt.getX(k + 2)); tgt.setX(k + 1, tgt.getX(k + 2));
        }
        ib.needsUpdate = true; id.needsUpdate = true;
      });
      // cửa mở ra thì thấy mặt trong của tấm vỏ (mô hình chỉ có 1 lớp vỏ) → vật liệu riêng, đặc, 2 mặt; kính/đèn giữ nguyên
      solidify(door, (m) => m === TRUCK_GLASS || m.type === "MeshBasicMaterial");
      w.userData.door = door;
    }
    // đo chiều cao mặt capô tại chỗ đặt vũng nước
    w.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(PUDDLE_L[0], 5, PUDDLE_L[2]), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(w, true)[0];
    if (hit) HOOD_Y = hit.point.y;
    return w;
  }, [src]);
  const heads = useMemo(() => [0, 1].map(() => {
    const l = new THREE.SpotLight("#ffe8c8", 220, 60, deg(30), 0.5, 2);
    l.target.position.set(0, WALK ? -0.8 : -2.2, 12); l.add(l.target); // C15: chùm pha rọi xa hơn, không đổ vệt chói ngay dưới chân
    return l;
  }), []);
  const idle = 0.004 * Math.sin(t * 52); // máy nổ: rung nhẹ
  const k = CAR_LEN / 164; // đơn vị gốc → m
  heads.forEach((l) => { l.intensity = 220 * (1 + 2.2 * TRUCK_FLASH); });
  // C20–C21: cửa kính bán tải trong dần khi cúi soi ghế phụ (cùng vật liệu với C15–C19 → không nhảy ở điểm nối)
  if (TRUCK_GLASS && WALK) TRUCK_GLASS.opacity = CABIN ? lerp(0.3, 0.16, smooth(t - MODE_T0, 1.5, 3.2)) : 0.3;
  return (
    <group position={[TRUCK.x, 0, TRUCK.z]} rotation={[0, TRUCK.yaw, deg(-2)]}>
      <group position={[0, idle, 0]}>
        <primitive object={car} />
        {car.userData.door && <group matrixAutoUpdate={false} matrix={passDoorM(DOOR_ANG)}><primitive object={car.userData.door} /></group>}
        <pointLight position={[0.2, 1.2, 0.2]} color="#ffcf8a" intensity={1.6} distance={2.6} decay={2} />
        {[-22, 22].map((x, i) => (
          <group key={x} position={[x * k, 27 * k, 80.5 * k]}>
            <sprite scale={[1.2 * (1 + 0.8 * TRUCK_FLASH), 1.2 * (1 + 0.8 * TRUCK_FLASH), 1]} position={[0, 0, 0.05]}><spriteMaterial map={glow} color="#ffe6c0" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.9} /></sprite>
            <primitive object={heads[i]} />
          </group>
        ))}
        {(CABIN || WALK) && <CarInterior t={t} />}
        {CABIN && <HoodPuddle t={t - MODE_T0} />}
        {/* vũng nước dưới xe */}
        <mesh position={[0.2, 0.012, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.4, 40]} />
          <meshPhysicalMaterial color="#0c1214" roughness={0.03} metalness={0.1} clearcoat={1} transparent opacity={0.8} />
        </mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- C20–C21: vũng nước trên capô + nội thất xe
// C20 (xe con thay cho xe bán tải → vũng nước nằm trên capô thay cho tấm bạt): gợn MỘT vòng như có gì bên dưới cử động
const HoodPuddle: React.FC<{ t: number }> = ({ t }) => {
  const r = clamp01((t - RIPPLE_T) / 0.75);
  const ring2 = clamp01((t - RIPPLE_T - 0.12) / 0.75);
  return (
    <group position={[PUDDLE_L[0], HOOD_Y + 0.03, PUDDLE_L[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh scale={[1, 0.72, 1]}>
        <circleGeometry args={[0.4, 48]} />
        <meshPhysicalMaterial color="#040607" roughness={0.03} metalness={0.3} clearcoat={1} clearcoatRoughness={0.02} transparent opacity={0.9} />
      </mesh>
      {t > RIPPLE_T && r < 1 && (
        <mesh position={[0.04, 0, 0.002]} scale={[0.02 + r * 0.36, (0.02 + r * 0.36) * 0.72, 1]}>
          <ringGeometry args={[0.85, 1, 64]} />
          <meshBasicMaterial color="#e6eef5" transparent opacity={0.9 * (1 - r)} depthWrite={false} />
        </mesh>
      )}
      {t > RIPPLE_T + 0.12 && ring2 < 1 && (
        <mesh position={[0.04, 0, 0.003]} scale={[0.02 + ring2 * 0.2, (0.02 + ring2 * 0.2) * 0.72, 1]}>
          <ringGeometry args={[0.9, 1, 64]} />
          <meshBasicMaterial color="#b9c8d6" transparent opacity={0.35 * (1 - ring2)} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

// nội thất (file xe không có ghế): sàn, 2 ghế trước, băng ghế sau, táp-lô, vô lăng
// C21: áo khoác vải bạt nâu ướt sũng trên ghế phụ (bên -x), nước nhỏ xuống thảm (GIEO tập 2)
// tấm bạt trên ghế sau (C36): phủ một vật dài, nặng (gồ lên dọc ghế, lõm ở giữa), nước mưa đọng trong chỗ lõm; C45: màn hình điện thoại sáng xuyên lớp nhựa
let TARP_PHONE = 0;
export const setTarpPhone = (k: number) => { TARP_PHONE = k; };
export const TARP_C: V3 = [-0.05, 0.62, -0.86]; // tâm tấm bạt (hệ cục bộ xe)
const BackSeatTarp: React.FC = () => {
  // bạt nhựa xanh dương sẫm (loại bạt che đồ thông dụng), ướt bóng, nếp gấp tối
  const tex = useMemo(() => canvasTex(512, 512, (c) => {
    c.fillStyle = "#2c5a82"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(0,10,25,${0.18 + rnd(i) * 0.3})`; c.lineWidth = 2 + rnd(i + 1) * 7; c.beginPath(); const y = rnd(i + 2) * 512; c.moveTo(0, y); c.bezierCurveTo(170, y + 40 * (rnd(i + 3) - 0.5), 340, y - 40 * rnd(i + 4), 512, y + 25 * (rnd(i + 5) - 0.5)); c.stroke(); }
    c.strokeStyle = "rgba(220,230,240,0.35)"; c.lineWidth = 3; for (let x = 16; x < 512; x += 96) { c.beginPath(); c.arc(x, 14, 6, 0, Math.PI * 2); c.stroke(); } // khoen mép bạt
  }), []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.36, 0.62, 68, 31); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const along = Math.exp(-((x / 0.5) ** 6)); // vật dài ~1 m dọc ghế
      const bump = 0.15 * along * Math.exp(-((z / 0.17) ** 2)); // gồ lên
      const sag = 0.05 * along * Math.exp(-((z / 0.07) ** 2)) * Math.exp(-((x / 0.3) ** 2)); // lõm dài ở giữa (bạt võng xuống giữa hai chỗ gồ)
      const drape = -0.12 * Math.max(0, Math.abs(z) - 0.24) / 0.07 - 0.1 * Math.max(0, Math.abs(x) - 0.6) / 0.08; // mép rủ xuống
      const wrinkle = 0.006 * Math.sin(x * 23 + z * 7) * Math.sin(z * 19 - x * 5);
      p.setY(i, bump - sag + Math.max(-0.22, drape) + wrinkle);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const puddle = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0b1214", roughness: 0.02, metalness: 0.2, clearcoat: 1 }), []);
  const scr = useMemo(() => canvasTex(512, 160, (c) => {
    c.fillStyle = "#cfe3ff"; c.fillRect(0, 0, 512, 160);
    c.fillStyle = "#0b1a2c"; c.textAlign = "center"; c.font = "bold 46px 'DejaVu Sans', sans-serif";
    c.fillText("Calling:", 256, 62); c.fillText("Alder Falls Sheriff", 256, 124);
  }), []);
  const halo = useMemo(() => canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(0.35, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }), []);
  return (
    <group position={TARP_C}>
      <mesh geometry={geo} castShadow receiveShadow><meshPhysicalMaterial map={tex} color="#ffffff" roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.2} side={THREE.DoubleSide} /></mesh>
      {/* nước đọng trong chỗ lõm */}
      <mesh position={[0.02, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.22, 1]}><circleGeometry args={[0.26, 40]} /><primitive object={puddle} attach="material" /></mesh>
      {/* C45: màn hình điện thoại sáng xuyên qua lớp bạt nhựa ở đầu tấm bạt gần cửa (chữ đọc từ phía cửa phụ) */}
      {TARP_PHONE > 0 && <>
        <mesh position={[-0.27, 0.142, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} renderOrder={2}><planeGeometry args={[0.2, 0.0625]} /><meshBasicMaterial map={scr} transparent opacity={0.85 * TARP_PHONE} toneMapped={false} depthWrite={false} /></mesh>
        <mesh position={[-0.27, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}><planeGeometry args={[0.5, 0.42]} /><meshBasicMaterial map={halo} color="#9cc4ff" transparent opacity={0.55 * TARP_PHONE} blending={THREE.AdditiveBlending} toneMapped={false} depthWrite={false} /></mesh>
        <pointLight position={[-0.27, 0.3, 0]} color="#bcd6ff" intensity={0.5 * TARP_PHONE} distance={0.9} decay={2} />
      </>}
    </group>
  );
};
const CarInterior: React.FC<{ t: number }> = ({ t }) => {
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ color: "#35312c", roughness: 0.95 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151413", roughness: 0.7 }), []);
  const jacketMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#2b1c10", roughness: 0.6, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4, sheenColor: new THREE.Color("#7a5a38") }), []);
  const water = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#cfe0ea", roughness: 0.02, transmission: 0.6, transparent: true, opacity: 0.7, clearcoat: 1 }), []);
  // áo khoác vò nhàu: khối cầu dẹt + nhiễu, một tay áo rủ xuống mép ghế
  const jacket = useMemo(() => {
    const body = new THREE.SphereGeometry(1, 96, 48);
    const p = body.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1 + 0.12 * Math.sin(x * 7 + z * 3) * Math.cos(z * 6 - y * 4) + 0.06 * Math.sin(x * 15 + y * 9) + 0.035 * Math.sin(x * 31 + z * 23) * Math.sin(z * 27 - x * 11); // nếp nhăn vải
      p.setXYZ(i, x * 0.23 * n, Math.max(y, -0.3) * 0.07 * n, z * 0.25 * n);
    }
    body.computeVertexNormals();
    const sleeve = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.04, 0.12), new THREE.Vector3(0.1, 0.03, 0.27), new THREE.Vector3(0.12, -0.08, 0.34), new THREE.Vector3(0.1, -0.2, 0.36),
    ]), 24, 0.045, 12, false);
    return { body, sleeve };
  }, []);
  const SEAT_X = -0.4, CUSH_Y = 0.56, TIP: V3 = [SEAT_X + 0.1, CUSH_Y + 0.07 - 0.2, 0.12 + 0.36];
  // giọt nước rơi từ đầu tay áo xuống thảm (rơi 0,3 s, mỗi 0,55 s một giọt)
  const drips = [0, 1, 2].map((k) => {
    const ph = ((t + k * 0.55) % 1.65) / 1.65 * 3; // 0..3, rơi trong khoảng 0..0,55
    const f = clamp01(ph / 1);
    return { y: TIP[1] - 0.03 - f * f * (TIP[1] - 0.4), vis: ph < 1, grow: ph < 1 ? 1 : 0 };
  });
  return (
    <group name="TRUCK_INT">
      <mesh position={[0, 0.37, -0.2]} material={dark}><boxGeometry args={[1.55, 0.04, 2.6]} /></mesh>
      {/* thảm ghế phụ: vết ướt sẫm, bóng */}
      <mesh position={[SEAT_X + 0.05, 0.395, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.18, 32]} />
        <meshPhysicalMaterial color="#0d0c0b" roughness={0.1} clearcoat={1} />
      </mesh>
      {[-0.4, 0.4].map((x) => (
        <group key={x} position={[x, 0, 0.12]}>
          <mesh position={[0, CUSH_Y, 0]} material={fabric}><boxGeometry args={[0.52, 0.14, 0.52]} /></mesh>
          <mesh position={[0, CUSH_Y + 0.36, -0.28]} rotation={[deg(-12), 0, 0]} material={fabric}><boxGeometry args={[0.52, 0.66, 0.13]} /></mesh>
          <mesh position={[0, CUSH_Y + 0.78, -0.36]} material={fabric}><boxGeometry args={[0.26, 0.18, 0.12]} /></mesh>
        </group>
      ))}
      <mesh position={[0, CUSH_Y - 0.02, -0.85]} material={fabric}><boxGeometry args={[1.4, 0.14, 0.5]} /></mesh>
      <mesh position={[0, CUSH_Y + 0.33, -1.12]} rotation={[deg(-14), 0, 0]} material={fabric}><boxGeometry args={[1.4, 0.6, 0.12]} /></mesh>
      <mesh position={[0, 0.86, 0.86]} material={dark}><boxGeometry args={[1.6, 0.26, 0.42]} /></mesh>
      <mesh position={[0.4, 0.98, 0.58]} rotation={[deg(-62), 0, 0]} material={dark}><torusGeometry args={[0.18, 0.018, 10, 40]} /></mesh>
      {/* áo khoác ướt trên ghế phụ */}
      <group position={[SEAT_X, CUSH_Y + 0.07, 0.12]}>
        <mesh geometry={jacket.body} material={jacketMat} position={[0, 0.03, 0]} rotation={[0, 0.4, 0.05]} />
        <mesh geometry={jacket.sleeve} material={jacketMat} />
        {/* cổ áo nhung sẫm + khoá kéo kim loại */}
        <mesh position={[-0.02, 0.07, -0.16]} rotation={[deg(70), 0, 0.3]}><torusGeometry args={[0.09, 0.025, 8, 24, Math.PI * 1.3]} /><meshStandardMaterial color="#24190f" roughness={0.9} /></mesh>
        <mesh position={[0.02, 0.085, 0.02]} rotation={[0, 0.4, 0]}><boxGeometry args={[0.012, 0.006, 0.3]} /><meshStandardMaterial color="#9a8f80" metalness={0.9} roughness={0.35} /></mesh>
      </group>
      <BackSeatTarp />
      {drips.map((d, i) => d.vis && (
        <mesh key={i} position={[TIP[0], d.y, TIP[2]]} scale={[1, 1.8, 1]} material={water}><sphereGeometry args={[0.008, 10, 8]} /></mesh>
      ))}
    </group>
  );
};

// cây bồ kết Mỹ (gleditsia-triacanthos-*.fbx): vài cây thật gần đường, rừng dựng bằng code lùi ra xa
const NEAR_TREES: { m: TreeKey; x: number; z: number; h: number; yaw: number }[] = [
  { m: "tree1", x: 8.2, z: 6.5, h: 12, yaw: 0.4 },
  { m: "tree2", x: 9.5, z: -3.0, h: 13.5, yaw: 2.1 },
  { m: "tree1", x: 10.5, z: 14.0, h: 14, yaw: 4.0 },
  { m: "tree2", x: -8.5, z: 3.0, h: 12.5, yaw: 1.2 },
  { m: "tree1", x: -9.8, z: -9.0, h: 11.5, yaw: 3.3 },
  { m: "tree2", x: 8.8, z: -14.0, h: 14, yaw: 5.2 },
];
const NearTrees: React.FC<{ trees: Record<TreeKey, THREE.BufferGeometry> }> = ({ trees }) => {
  const mats = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: "#3e342c", roughness: 0.9 }), // vỏ
    new THREE.MeshPhysicalMaterial({ color: "#34482b", roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.35, side: THREE.DoubleSide }), // lá ướt
  ], []);
  return (
    <group>
      {NEAR_TREES.map((tr, i) => (
        <mesh key={i} geometry={trees[tr.m]} material={mats} position={[tr.x, 0, tr.z]} rotation={[0, tr.yaw, 0]} scale={tr.h} receiveShadow />
      ))}
    </group>
  );
};

// thế giới C15 (đường đất, rừng, cây thật, bán tải, xe Cole, luồng đèn bán tải) — dùng chung cho Lot.tsx (C14b–C14d)
export const SceneWorld: React.FC<{ t: number; assets: Assets; zMax?: number }> = ({ t, assets, zMax }) => (
  <group>
    <Ground zMax={zMax} />
    <Forest far />
    <NearTrees trees={assets.trees} />
    <CarModel t={t} src={assets.car} />
    <Cruiser />
    <Beams />
    <BeamRain t={t} />
  </group>
);

// ---------------------------------------------------------------- scene
export const Mile14Raw: React.FC<{ at?: number; c17?: boolean; talk?: boolean; cabin?: boolean; walk?: boolean }> = ({ at, c17, talk, cabin, walk }) => {
  WALK = !!walk;
  C17 = !!c17 || !!cabin;
  TALK = !!talk;
  CABIN = !!cabin;
  const assets = useAssets(!!c17 || !!cabin || !!walk);
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = at ?? frame / FPS;
  return (
    <AbsoluteFill style={{ background: "#05080c" }}>
      {((!c17 && !cabin && !walk) || assets) && <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 200 }} shadows>
        <CameraRig t={t} />
        {/* ánh trăng xuyên mây rất yếu + ánh trời đêm */}
        <hemisphereLight args={["#2b3a52", "#0b0a08", 0.6]} />
        <directionalLight position={[-20, 30, 10]} color="#6f86ad" intensity={assets ? 0.9 : 0.25} />
        <Ground />
        <Forest far={!!assets} />
        {assets && <NearTrees trees={assets.trees} />}
        {assets ? <CarModel t={t} src={assets.car} /> : <Pickup t={t} />}
        <Cruiser />
        <Beams />
        <Rain t={t} />
        <BeamRain t={t} />
        {(c17 || cabin) && assets && <Person t={t} src={assets.person} hatSrc={assets.hat} />}
        {!c17 && !cabin && !walk && <PovRig t={t} />}
        {(talk || cabin || walk) && <HandFlash t={t} />}
      </ThreeCanvas>}
      {/* giọt mưa trên ống kính + vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)", pointerEvents: "none" }} />
      {false && talk && TALK_LINES.filter((l) => t >= l.a && t < l.b + 0.12).map((l) => (
        <div key={l.a} style={{ position: "absolute", left: 0, right: 0, bottom: 70, textAlign: "center" }}>
          <span style={{ display: "inline-block", background: "rgba(0,0,0,.55)", padding: "8px 18px", borderRadius: 6, color: "#fff", font: "500 34px 'DejaVu Sans', sans-serif" }}>
            <span style={{ font: "700 28px 'DejaVu Sans', sans-serif", color: l.who === "COLE" ? "#e8c27a" : "#9fd0ff", marginRight: 12 }}>{l.who === "COLE" ? "Cole" : "Me"}</span>{l.text}
          </span>
        </div>
      ))}
      <div style={{ position: "absolute", left: 40, top: 30, color: "rgba(255,255,255,.85)", font: "600 34px 'DejaVu Sans Mono', monospace", opacity: t < 2.2 && !c17 && !walk ? 1 : 0 }}>2:18 AM</div>
    </AbsoluteFill>
  );
};

// Cole cho Lot.tsx (C17–C21): t = giây kể từ đầu cảnh (talk/cabin)
export const ColePerson = Person;
