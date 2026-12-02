// The Column · Phần 1 (H1.01–H1.09, ~23,6 s): TÔI tỉnh dậy trên sàn ô tầng 48 của một cột tù thẳng đứng, chạm mép lỗ, ngồi dậy,
// thấy số 48 sơn đỏ, quay lại thấy ABEL (Mixamo „Boss") ngồi trên giường xi măng mài dao, đèn pin chiếu ông, ngẩng nhìn lỗ trần: các ô sáng chồng lên nhau, một khuôn mặt thò ra rồi thụt vào.
// Toạ độ cảnh (m): x Đông, y lên, z Nam (yaw 0 nhìn về −z = Bắc). Ô trong: x,z ∈ [−3.4, 3.4] (6,8 m), cao 3.0; lỗ vuông ±0.8 ở sàn (y 0) và trần (y 3.0), mỗi tầng 3.4 m.
// Luật vật rắn: mọi vật đặc (transparent false, opacity 1, depthWrite true), panel mỏng DoubleSide.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { RAW_HFOV, canvasTex } from "../mile14/Scene";
import { buildRemyRig, type RemyRig } from "../mile14/Drive";
import { makeToon, makeOutline } from "../../character/materials";
import { makeRoomMat } from "./RoomMat";
import { KANAL_STIL } from "../../stile/richtungen";
import { solveArm, grip, wpos, type Arm } from "../mile14/Office";

type V3 = [number, number, number];
export const COL_FPS = 30;
export const COL_DURATION_S = 23.8;
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (t: number, a: number, b: number) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const R = 3.4, HT = 3.0, SL = 0.4, LV = HT + SL, H = 1.15, WALL = 0.35; // nửa ô, cao ô, dày sàn, chiều cao tầng, nửa lỗ, dày tường
export const VFOV = (2 * Math.atan(Math.tan(deg(RAW_HFOV / 2)) * (9 / 16)) * 180) / Math.PI;

// ---------------------------------------------------------------- thời gian (s)
// scripts/column_p1_assets.py đọc khối này bằng regex (JSON) → giữ dạng "khoá": số
export const CTL = {
  "dur": 23.8,
  "bup": 2.5,
  "reachA": 2.2, "slip": 3.0, "pebble": 4.0,
  "sitA": 4.4, "sitB": 5.8,
  "line1": 0.9, "line2": 6.3,
  "scrapeA": 8.0, "scrapeB": 10.4, "stroke": 0.55,
  "turnA": 8.4, "turnB": 9.9,
  "line3": 10.8,
  "flashA": 12.75, "click": 13.3,
  "line4": 13.7,
  "line5": 16.5,
  "kniveA": 16.5, "kniveB": 17.5,
  "lookA": 17.9, "lookB": 19.6,
  "faceA": 20.9, "faceB": 22.9
};
const C = CTL;

// ---------------------------------------------------------------- máy quay
type Key = { t: number; p: V3; yaw: number; pitch: number; roll?: number };
const SEAT: V3 = [0.5, 0.95, 2.05];
const KEYS: Key[] = [
  { t: 0, p: [2.3, 0.17, 2.4], yaw: -135, pitch: 60 },
  { t: 1.6, p: [2.3, 0.17, 2.4], yaw: -128, pitch: 62 },
  { t: 2.0, p: [1.6, 0.2, 2.2], yaw: -60, pitch: 20 },
  { t: 2.9, p: [0.72, 0.36, 1.77], yaw: 0, pitch: -34, roll: -6 },
  { t: 4.1, p: [0.72, 0.36, 1.77], yaw: 0, pitch: -34, roll: -6 },
  { t: 4.9, p: [0.7, 0.62, 1.9], yaw: -4, pitch: -38 },
  { t: 5.4, p: [0.6, 0.9, 2.0], yaw: -4, pitch: -46 },
  { t: 5.8, p: [0.55, 0.93, 2.03], yaw: -5, pitch: -40 },
  { t: 6.2, p: SEAT, yaw: -6, pitch: 1 },
  { t: 6.6, p: SEAT, yaw: -10, pitch: 5 },
  { t: 8.4, p: SEAT, yaw: -10, pitch: 5 },
  { t: 9.9, p: SEAT, yaw: 135, pitch: -6 },
  { t: 17.9, p: SEAT, yaw: 135, pitch: -6 },
  { t: 19.6, p: SEAT, yaw: 18, pitch: 48 },
  { t: 23.8, p: SEAT, yaw: 18, pitch: 48 },
];
export const camAt = (t: number) => {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = smooth(t, a.t, b.t);
  const mix = (x: number, y: number) => lerp(x, y, k);
  const breath = Math.sin(t * 1.5) * 0.004;
  const sway = Math.sin(t * 0.9) * 0.6;
  return {
    pos: [mix(a.p[0], b.p[0]), mix(a.p[1], b.p[1]) + breath, mix(a.p[2], b.p[2])] as V3,
    yaw: mix(a.yaw, b.yaw) + sway * 0.5, pitch: mix(a.pitch, b.pitch) + Math.sin(t * 1.1 + 1) * 0.5, roll: mix(a.roll ?? 0, b.roll ?? 0),
  };
};
const camMatrix = (t: number) => {
  const c = camAt(t);
  return new THREE.Matrix4().compose(new THREE.Vector3(...c.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(c.pitch), deg(c.yaw), deg(c.roll), "YXZ")), new THREE.Vector3(1, 1, 1));
};
// đèn huỳnh quang: chớp
export const lampI = (t: number) => {
  const dip = (a: number, w: number) => (t > a && t < a + w ? 0 : 1);
  return Math.min(dip(C.bup, 0.09), dip(C.bup + 0.2, 0.05), dip(0.45, 0.04), dip(5.3, 0.06), dip(12.0, 0.05), dip(19.9, 0.07)) * (0.96 + 0.04 * Math.sin(t * 90));
};

export const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.2;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.04);
    scene.background = new THREE.Color(0x050605);
    const { pos, yaw, pitch, roll } = camAt(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.rotation.order = "YXZ";
    cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.03; cam.far = 160;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- tài nguyên
export type Assets = { body: THREE.Group; remy: THREE.Group; mari: THREE.Group; lookA: THREE.Group; lookB: THREE.Group; abel: THREE.Group; knife: THREE.Group; conc: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture } };
export const loadTex = (file: string, color = false) => new THREE.TextureLoader().loadAsync(staticFile(file)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; });
const loadFbx = (file: string) => new Promise<THREE.Group>((res, rej) => { let g: THREE.Group | null = null; const mgr = new THREE.LoadingManager(() => res(g!)); mgr.onError = (u) => console.warn("thiếu file", u); new FBXLoader(mgr).load(staticFile(file), (x) => { g = x; }, undefined, rej); });
const useAssets = () => {
  const [obj, setObj] = useState<Assets | null>(null);
  const [handle] = useState(() => delayRender("column assets", { timeoutInMilliseconds: 600000 }));
  useEffect(() => {
    (async () => {
      const [body, mari, lookA, lookB, abel, knife, map, normal, rough] = await Promise.all([loadFbx("mile14/talk-c.fbx"), loadFbx("column/mari.fbx"), loadFbx("column/look-prisoner.fbx"), loadFbx("column/look-ch10.fbx"), loadFbx("column/abel-zombie.fbx"), loadFbx("column/knife.fbx"), loadTex("column/conc-wall.jpg", true), loadTex("column/conc-normal.jpg"), loadTex("column/conc-roughness.jpg")]);
      setObj({ body, remy: SkeletonUtils.clone(body) as THREE.Group, mari, lookA, lookB, abel, knife, conc: { map, normal, rough } }); continueRender(handle);
    })();
  }, [handle]);
  return obj;
};
const solid = <T extends THREE.Material>(m: T): T => { m.transparent = false; m.opacity = 1; m.depthWrite = true; m.side = THREE.DoubleSide; return m; };

// ---------------------------------------------------------------- bê tông
const useConcrete = (c: Assets["conc"]) => useMemo(() => {
  c.map.repeat.set(1, 1); c.normal.repeat.set(3, 3);
  return solid(new THREE.MeshStandardMaterial({ map: c.map, normalMap: c.normal, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.92, metalness: 0.02, color: "#8f918d" }));
}, [c]);
const useLevelMats = (base: THREE.MeshStandardMaterial) => useMemo(() => Array.from({ length: 9 }, (_, i) => { const m = base.clone(); m.emissive = new THREE.Color("#2b3430").multiplyScalar(i === 0 ? 0 : 0.9 / (1 + 0.45 * i)); return solid(m); }), [base]);

const OutCtx = createContext<THREE.Material | null>(null);
const Box: React.FC<{ a: V3; b: V3; mat: THREE.Material }> = ({ a, b, mat }) => {
  const out = useContext(OutCtx);
  const pos: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const args: V3 = [Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])];
  return <>
    <mesh position={pos} material={mat}><boxGeometry args={args} /></mesh>
    {out && <mesh position={pos} material={out}><boxGeometry args={args} /></mesh>}
  </>;
};
// tấm sàn/trần có lỗ vuông giữa (bốn khối quanh lỗ)
const Slab: React.FC<{ y0: number; y1: number; mat: THREE.Material }> = ({ y0, y1, mat }) => {
  const X = R + WALL;
  return <>
    <Box a={[-X, y0, -X]} b={[X, y1, -H]} mat={mat} />
    <Box a={[-X, y0, H]} b={[X, y1, X]} mat={mat} />
    <Box a={[-X, y0, -H]} b={[-H, y1, H]} mat={mat} />
    <Box a={[H, y0, -H]} b={[X, y1, H]} mat={mat} />
  </>;
};
// một tầng: sàn (y0), tường 2,6 m, trần dày 0,4; tầng 0 là ô của TÔI
const Level: React.FC<{ k: number; mat: THREE.Material }> = ({ k, mat }) => {
  const y0 = k * LV, X = R + WALL;
  return <group>
    <Slab y0={y0 - SL} y1={y0} mat={mat} />
    <Box a={[-X, y0, -X]} b={[X, y0 + HT, -R]} mat={mat} />
    <Box a={[-X, y0, R]} b={[X, y0 + HT, X]} mat={mat} />
    <Box a={[-X, y0, -R]} b={[-R, y0 + HT, R]} mat={mat} />
    <Box a={[R, y0, -R]} b={[X, y0 + HT, R]} mat={mat} />
    <mesh position={[1.5, y0 + HT - 0.1, 2.9]}><boxGeometry args={[2.4, 0.3, 0.6]} /><meshBasicMaterial color="#ffd27d" transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    <mesh position={[1.5, y0 + HT - 0.03, 2.9]}><boxGeometry args={[1.6, 0.05, 0.14]} /><meshBasicMaterial color={new THREE.Color("#e8f4ee").multiplyScalar(1.5)} toneMapped={false} /></mesh>
    <mesh position={[-1.6, y0 + HT - 0.1, -2.0]}><boxGeometry args={[2.4, 0.3, 0.6]} /><meshBasicMaterial color="#ffd27d" transparent opacity={0.1} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    <mesh position={[-1.6, y0 + HT - 0.03, -2.0]}><boxGeometry args={[1.6, 0.05, 0.14]} /><meshBasicMaterial color={new THREE.Color("#e8f4ee").multiplyScalar(1.5)} toneMapped={false} /></mesh>
  </group>;
};

// số 48 sơn đỏ chảy giọt trên tường Bắc
const Paint48: React.FC<{ num?: string }> = ({ num = "48" }) => {
  const tex = useMemo(() => canvasTex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = "#c4231d"; c.font = "bold 190px 'DejaVu Sans'"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `bold ${num.length > 2 ? 140 : 190}px 'DejaVu Sans'`; c.fillText(num, 128, 112);
    c.strokeStyle = "#8c1512"; c.lineCap = "round";
    [[62, 175, 60, 4], [104, 180, 34, 3], [152, 178, 78, 5], [196, 176, 42, 4], [128, 182, 24, 3]].forEach(([x, y, l, w]) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + l); c.stroke(); c.beginPath(); c.arc(x, y + l + 2, w * 0.7, 0, 7); c.fillStyle = "#8c1512"; c.fill(); });
  }, true), [num]);
  return <mesh position={[1.4, 1.75, -R + 0.005]}><planeGeometry args={[1.2, 1.2]} /><meshStandardMaterial map={tex} roughness={0.7} alphaTest={0.5} side={THREE.DoubleSide} /></mesh>;
};

// đèn lồng nhỏ ở bốn góc trần ô 0 (ánh vàng đục, có lồng sắt, quầng sáng + vệt sáng trên tường)
const CornerLamps: React.FC<{ li: number }> = ({ li }) => {
  const on = li < 0.5 ? 0.05 : 1;
  const d = R - 0.18, y = HT - 0.22;
  return <>{([[1, 1], [-1, 1], [1, -1], [-1, -1]] as [number, number][]).map(([sx, sz], i) => (
    <group key={i} position={[sx * d, y, sz * d]}>
      <mesh><sphereGeometry args={[0.12, 12, 8]} /><meshBasicMaterial color={new THREE.Color("#ffcf7a").multiplyScalar(on)} toneMapped={false} /></mesh>
      <mesh><sphereGeometry args={[0.55, 14, 10]} /><meshBasicMaterial color="#ffd27d" transparent opacity={0.2 * on} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh><boxGeometry args={[0.2, 0.2, 0.2]} /><meshBasicMaterial color="#1a1512" wireframe /></mesh>
      <mesh position={[-sx * 0.17 + sx * 0.17, 0, 0]} />
    </group>
  ))}</>;
};

// giường xi măng sát tường Nam (ABEL ngồi)
export const BENCH = { x0: -1.9, x1: -0.1, z0: 3.0, z1: R, top: 0.44 };

// khuôn mặt thò ra: đầu của một người khác (Remy / Mari) ở tư thế gốc, nằm sấp nhìn xuống phía máy quay; thân cắt bỏ dưới cổ bằng mặt phẳng cắt (cổ ẩn sau mép sàn tầng trên)
const Peek: React.FC<{ src: THREE.Group; pos: V3; yaw: number; vis: number; t: number; off: number }> = ({ src, pos, yaw, vis, t, off }) => {
  const q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), [yaw]);
  const o = useMemo(() => {
    const root = SkeletonUtils.clone(src) as THREE.Group;
    const mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(src.animations[0]).play();
    mixer.setTime(0); root.updateMatrixWorld(true);
    let head: THREE.Object3D | undefined; root.traverse((n) => { if (/Head$/.test(n.name) && (n as THREE.Bone).isBone) head = n; });
    const h0 = head!.getWorldPosition(new THREE.Vector3());
    root.scale.setScalar(1.55 / h0.y); // người thật cao ~1,7 m; ở xa trông nhỏ theo phối cảnh
    root.traverse((m) => {
      const me = m as THREE.Mesh; if (!me.isMesh) return;
      me.visible = true; me.frustumCulled = false;
      const fix = (x: THREE.Material) => { const tr = x.transparent; const c = solid(x.clone()) as THREE.MeshStandardMaterial; if (tr) c.alphaTest = 0.5; if (c.map) { c.emissiveMap = c.map; c.emissive = new THREE.Color(0.3, 0.27, 0.26); } else c.emissive = new THREE.Color(0.12, 0.1, 0.09); return c; };
      me.material = Array.isArray(me.material) ? me.material.map(fix) : fix(me.material);
    });
    root.updateMatrixWorld(true);
    const fb = new THREE.Box3().setFromObject(root); root.position.y -= Math.min(0, fb.min.y) * 0 + 0;
    return { root, mixer, dur: src.animations[0].duration };
  }, [src]);
  if (vis < 0.001) return null;
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const P = new THREE.Vector3(pos[0], pos[1], pos[2]).addScaledVector(fwd, -(1 - vis) * 0.8);
  o.mixer.setTime(((t + off) % o.dur + o.dur) % o.dur);
  o.root.updateMatrixWorld(true);
  return <group position={P.toArray()} quaternion={q}><primitive object={o.root} /></group>;
};

// ---------------------------------------------------------------- phòng
export const Cell: React.FC<{ t: number; conc: Assets["conc"]; lookA?: THREE.Group; lookB?: THREE.Group; toon?: boolean; num?: string }> = ({ t, conc, lookA, lookB, toon, num }) => {
  const mat0 = useConcrete(conc);
  const mats0 = useLevelMats(mat0);
  const tm = useMemo(() => toon ? Array.from({ length: 17 }, (_, i) => makeRoomMat(i - 8)) : null, [toon]);
  const outM = useMemo(() => toon ? makeOutline(KANAL_STIL, "#000", 0.035) : null, [toon]);
  const mat = tm ? tm[8] : mat0;
  const mats = mats0;
  const li = lampI(t);
  const lamp = useMemo(() => new THREE.PointLight("#dfeee6", 0, 14, 1.6), []);
  lamp.intensity = 14 * li; lamp.position.set(1.5, HT - 0.3, 2.9);
  const lamp2 = useMemo(() => new THREE.PointLight("#dfeee6", 0, 12, 1.6), []);
  lamp2.intensity = 9 * li; lamp2.position.set(-1.6, HT - 0.3, -2.0);
  const tube = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), []);
  tube.color.setRGB(1.6, 1.7, 1.65).multiplyScalar(li < 0.5 ? 0.04 : 1);
  tm?.forEach((m) => { m.uniforms.uOn.value = li < 0.5 ? 0.05 : 1; });
  const levels = [-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8];
  const peek = (a: number, b: number) => smooth(t, a, a + 0.6) * (1 - smooth(t, b, b + 0.4));
  return <OutCtx.Provider value={outM}><group>
    <primitive object={lamp} /><primitive object={lamp2} />
    <mesh position={[1.5, HT - 0.03, 2.9]}><boxGeometry args={[1.6, 0.05, 0.14]} /><primitive object={tube} attach="material" /></mesh>
    <mesh position={[-1.6, HT - 0.03, -2.0]}><boxGeometry args={[1.6, 0.05, 0.14]} /><primitive object={tube} attach="material" /></mesh>
    {toon && <CornerLamps li={li} />}
    <Level k={0} mat={mat} />
    {levels.map((k) => <Level key={k} k={k} mat={tm ? tm[k + 8] : mats[Math.min(8, Math.abs(k))]} />)}
    <Paint48 num={num} />
    <Box a={[BENCH.x0, 0, BENCH.z0]} b={[BENCH.x1, BENCH.top, BENCH.z1]} mat={mat} />
    {/* khuôn mặt tù nhân thò ra mép lỗ ở tầng trên (mặt Boss, nằm sấp nhìn xuống) */}
    {lookA && <Peek src={lookA} pos={[0.45, LV, -1.45]} yaw={0.2} vis={peek(C.faceA, C.faceB)} t={t} off={0} />}
    {lookB && <Peek src={lookB} pos={[-0.35, LV, -1.5]} yaw={-0.15} vis={peek(C.faceA + 0.6, C.faceB - 0.2)} t={t} off={1.7} />}
    {/* viên sỏi rơi xuống lỗ */}
    {t > C.pebble && t < C.pebble + 1.4 && <mesh position={[0.55, -0.5 * 9.8 * (t - C.pebble) ** 2 * 0.5 + 0.02, 0.72]}><dodecahedronGeometry args={[0.012, 0]} /><meshStandardMaterial color="#77756f" roughness={1} /></mesh>}
  </group></OutCtx.Provider>;
};

// ---------------------------------------------------------------- ABEL (Mixamo „Boss", clip Sitting Idle, có xương trùng → đồng bộ như áo Cole)
const ABEL_SCALE = 0.0092;
const ABEL_POS: V3 = [-1.0, 0.0, 3.2]; // hông clip Sitting Idle cao 0,48 m → hông ở 0,54, đúng mặt giường (0,44) + 0,1
const useAbel = (src: THREE.Group, knifeSrc: THREE.Group) => useMemo(() => {
  const root = SkeletonUtils.clone(src) as THREE.Group;
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    m.frustumCulled = false; m.castShadow = false;
    m.material = ([] as THREE.Material[]).concat(m.material).map((x) => { const y = x.clone(); return solid(y); }) as THREE.Material[];
    if (!Array.isArray(m.material)) return;
    if (m.material.length === 1) m.material = m.material[0];
  });
  root.scale.setScalar(ABEL_SCALE);
  const bones: Record<string, THREE.Bone[]> = {};
  root.traverse((o) => { if ((o as THREE.Bone).isBone) (bones[o.name] ??= []).push(o as THREE.Bone); });
  const primary: Record<string, THREE.Bone> = {};
  for (const n of Object.keys(bones)) primary[n] = root.getObjectByName(n) as THREE.Bone;
  const mixer = new THREE.AnimationMixer(root);
  const clip = src.animations[0];
  const action = mixer.clipAction(clip); action.play();
  const rest = new Map<THREE.Bone, THREE.Quaternion>(); Object.values(bones).flat().forEach((b) => rest.set(b, b.quaternion.clone()));
  const knife = knifeSrc.clone(true);
  knife.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = solid(new THREE.MeshStandardMaterial({ color: "#a9adb2", metalness: 0.85, roughness: 0.32 })); });
  const kg = new THREE.Group(); knife.scale.setScalar(0.0042 / ABEL_SCALE); kg.add(knife);
  primary["mixamorigRightHand"].add(kg);
  return { root, bones, primary, mixer, clip, rest, kg, knife };
}, [src, knifeSrc]);
const rotW = (b: THREE.Bone, axis: THREE.Vector3, ang: number) => {
  b.parent!.updateWorldMatrix(true, false);
  const pq = b.parent!.getWorldQuaternion(new THREE.Quaternion());
  b.quaternion.premultiply(pq).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, ang)).premultiply(pq.clone().invert());
};
const Abel: React.FC<{ t: number; src: THREE.Group; knifeSrc: THREE.Group }> = ({ t, src, knifeSrc }) => {
  const A = useAbel(src, knifeSrc);
  const { root, bones, primary, mixer, clip, rest, kg } = A;
  mixer.setTime(t % clip.duration);
  root.position.set(...ABEL_POS); root.rotation.set(0, Math.PI, 0);
  root.updateMatrixWorld(true);
  // mài dao: cẳng tay đẩy qua lại theo nhịp xoẹt xoẹt
  const sharp = smooth(t, C.scrapeA - 0.3, C.scrapeA) * (1 - smooth(t, C.scrapeB, C.scrapeB + 0.5));
  const ph = ((t - C.scrapeA) / C.stroke) * 2 * Math.PI;
  const fa = primary["mixamorigRightForeArm"], ra = primary["mixamorigRightArm"];
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  if (sharp > 0.001) rotW(fa, Z, 0.16 * sharp * Math.sin(ph));
  const kU = smooth(t, C.kniveA, C.kniveB);
  if (kU > 0.001) { rotW(ra, X, 0.35 * kU); rotW(fa, X, 0.8 * kU); }
  // đầu: gật theo nhịp nói, ngẩng lên khi chỉ trần
  const talk = (a: number, b: number) => (t > a && t < b ? 1 : 0);
  const sp = Math.max(talk(C.line3, C.line3 + 1.9), talk(C.line5, C.line5 + 4.1));
  const hd = primary["mixamorigHead"], nk = primary["mixamorigNeck"];
  rotW(nk, X, -0.18 * smooth(t, C.kniveA, C.kniveB + 0.6) + 0.05 * sp * Math.sin(t * 9));
  for (const [n, list] of Object.entries(bones)) for (const b of list) if (b !== primary[n] && n !== "mixamorigHips") b.quaternion.copy(primary[n].quaternion);
  root.updateMatrixWorld(true);
  kg.position.set(0, 7, 0); kg.rotation.set(0, 0, 0); // (căn chỉnh theo ảnh thử)
  void hd; void rest;
  return <primitive object={root} />;
};

// ---------------------------------------------------------------- đèn pin
const useGlow = () => useMemo(() => canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), []);
type FlashRef = { m: THREE.Matrix4; on: boolean; lp: THREE.Vector3; lt: THREE.Vector3; i: number };
const Flashlight: React.FC<{ fref: FlashRef }> = ({ fref }) => {
  const { scene } = useThree();
  const g = useMemo(() => new THREE.Group(), []);
  const light = useMemo(() => new THREE.SpotLight("#f4f6ff", 0, 60, deg(26), 0.85, 1.4), []);
  useLayoutEffect(() => { scene.add(light.target); return () => { scene.remove(light.target); }; }, [scene, light]);
  const glow = useGlow();
  const body = useMemo(() => solid(new THREE.MeshStandardMaterial({ color: "#17181a", roughness: 0.45, metalness: 0.6 })), []);
  const knurl = useMemo(() => solid(new THREE.MeshStandardMaterial({ color: "#0e0f10", roughness: 0.8, metalness: 0.4 })), []);
  g.matrixAutoUpdate = false; g.matrix.copy(fref.m); g.visible = fref.on;
  light.position.copy(fref.lp); light.target.position.copy(fref.lt); light.target.updateMatrixWorld(); light.intensity = fref.i;
  const lit = fref.i > 0;
  return <>
    <primitive object={g}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.03]} material={body}><cylinderGeometry args={[0.017, 0.017, 0.2, 18]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]} material={knurl}><cylinderGeometry args={[0.0185, 0.0185, 0.09, 18]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]} material={body}><cylinderGeometry args={[0.027, 0.018, 0.06, 20]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.145]} material={body}><cylinderGeometry args={[0.028, 0.028, 0.03, 20]} /></mesh>
      <mesh position={[0, 0, 0.161]}><circleGeometry args={[0.024, 24]} /><meshBasicMaterial color={lit ? "#fbfcff" : "#3a3d42"} toneMapped={!lit} /></mesh>
      {lit && <sprite position={[0, 0, 0.2]} scale={[0.22, 0.22, 1]}><spriteMaterial map={glow} color="#eef2ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.75} /></sprite>}
    </primitive>
    <primitive object={light} />
  </>;
};

// ---------------------------------------------------------------- thân + tay TÔI (Remy Mixamo, đầu ẩn; nằm sấp phía sau máy quay rồi ngồi dậy)
type Pose = { w: THREE.Vector3; f: THREE.Vector3; n: THREE.Vector3; g: number; th: number; per?: number[] };
const BodyRig: React.FC<{ t: number; src: THREE.Group; fref: FlashRef }> = ({ t, src, fref }) => {
  const rig = useMemo<RemyRig & { skinMats: THREE.MeshPhysicalMaterial[] }>(() => {
    const r = buildRemyRig(src);
    r.r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) ([] as THREE.Material[]).concat(m.material).forEach((x) => { if (/top/i.test(x.name) || (x as THREE.MeshPhysicalMaterial).color?.getHexString() === "8f8a62") (x as THREE.MeshPhysicalMaterial).color = new THREE.Color("#4f4c48"); }); });
    const skinMats: THREE.MeshPhysicalMaterial[] = [];
    r.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
      ([] as THREE.Material[]).concat(m.material).forEach((x) => { const pm = x as THREE.MeshPhysicalMaterial; if (/body/i.test(x.name) || pm.sheen > 0) { pm.color = new THREE.Color(0.42, 0.38, 0.36); pm.sheen = 0.05; pm.roughness = 0.8; pm.specularIntensity = 0.2; skinMats.push(pm); } }); });
    return { ...r, skinMats };
  }, [src]);
  const { r, g, bones, rest, primary, L, R, eyeMid, syncDup } = rig;
  const camM = camMatrix(t);
  const { pos, yaw } = camAt(t);
  const by = deg(yaw);
  const lean = deg(90) * (1 - smooth(t, C.sitA, C.sitB)); // 90° = nằm sấp, thân sau máy quay; 0 = ngồi thẳng
  g.position.set(...pos);
  g.rotation.order = "YXZ";
  g.rotation.set(lean, by + Math.PI, 0);
  r.position.set(-eyeMid.x, -eyeMid.y, -eyeMid.z - 0.07);
  for (const [b, q] of rest) b.quaternion.copy(q);
  for (const hb of bones["Head"] ?? []) hb.scale.setScalar(0.001);
  for (const nb of bones["Neck"] ?? []) nb.scale.setScalar(0.4);
  g.updateMatrixWorld(true);
  const camRel = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(camM);
  const camDir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(camM);
  const nrm = (v: THREE.Vector3) => v.clone().normalize();
  const fwd = new THREE.Vector3(-Math.sin(by), 0, -Math.cos(by)), right = new THREE.Vector3(Math.cos(by), 0, -Math.sin(by)), down = new THREE.Vector3(0, -1, 0);
  const E = new THREE.Vector3(...pos);
  const blend = (a: Pose, b: Pose, k: number): Pose => ({ w: a.w.clone().lerp(b.w, k), f: nrm(a.f.clone().lerp(b.f, k)), n: nrm(a.n.clone().lerp(b.n, k)), g: lerp(a.g, b.g, k), th: lerp(a.th, b.th, k), per: (a.per || b.per) ? [0, 1, 2, 3].map((i) => lerp((a.per ?? [1, 1, 1, 1])[i], (b.per ?? [1, 1, 1, 1])[i], k)) : undefined });
  const refPt = (A: Arm) => wpos(A.hand).lerp(wpos(A.mid), 0.75);
  const place = (A: Arm, p: Pose, pole: THREE.Vector3) => {
    let tgt = p.w.clone().sub(p.f.clone().multiplyScalar(0.075));
    const fb = [...A.fingers.flat(), ...A.thumb];
    for (let i = 0; i < 4; i++) {
      solveArm(A, tgt, pole, p.f, p.n, 0.35);
      for (const b of fb) b.quaternion.copy(rest.get(b)!);
      grip(A, p.g, p.th, 1, p.per ?? [1, 1, 1, 1]);
      g.updateMatrixWorld(true);
      tgt = tgt.add(p.w.clone().sub(refPt(A)).multiplyScalar(0.8));
    }
  };
  // tay nghỉ: buông phía sau/dưới máy quay, ngoài khung
  const restP = (s: number): Pose => ({ w: camRel(s * 0.22, -0.5, 0.25), f: nrm(camDir(0, -0.5, -0.6)), n: nrm(camDir(-s, 0, 0)), g: 0.45, th: 0.25 });
  let pR = restP(1), pL = restP(-1);
  // H1.02: tay phải chống xuống tìm mặt sàn, trượt qua mép lỗ (hụt) rồi rụt lại
  const kr = smooth(t, C.reachA, C.reachA + 0.7) * (1 - smooth(t, C.slip + 1.0, C.slip + 1.5));
  if (kr > 0) {
    const sl = smooth(t, C.slip - 0.15, C.slip + 0.25) * (1 - smooth(t, C.slip + 0.55, C.slip + 0.95));
    const edge: Pose = { w: new THREE.Vector3(0.64 - 0.02 * sl, 0.035 - 0.07 * sl, 0.93 - 0.1 * sl), f: nrm(new THREE.Vector3(0, -0.85 * sl, -1)), n: down.clone(), g: lerp(0.15, 0.4, sl), th: 0.2 };
    pR = blend(pR, edge, kr);
  }
  // H1.03: tay trái chống sàn lúc ngồi dậy
  const kl = smooth(t, C.sitA - 0.1, C.sitA + 0.35) * (1 - smooth(t, C.sitB - 0.5, C.sitB));
  if (kl > 0) pL = blend(pL, { w: new THREE.Vector3(pos[0] - 0.34, 0.03, pos[2] + 0.08), f: nrm(new THREE.Vector3(0.1, 0, -1)), n: down.clone(), g: 0.2, th: 0.2 }, kl);
  // H1.07: rút đèn pin, bật, chĩa vào ABEL
  const kF = smooth(t, C.flashA, C.flashA + 0.65);
  let aim = camDir(0, 0, -1);
  if (kF > 0) {
    const hold: Pose = { w: camRel(0.2, -0.17, -0.44), f: nrm(camDir(-0.9, 0.1, -0.3)), n: nrm(camDir(0.1, 0.75, -0.65)), g: 0.82, th: 0.45, per: [1, 1, 1.05, 1.1] };
    pR = blend(pR, hold, kF);
    aim = nrm(camDir(-0.03, 0.04, -1));
  }
  const poleL = down.clone().multiplyScalar(0.4).add(right.clone().multiplyScalar(-1)).add(fwd.clone().multiplyScalar(-0.35));
  const poleR = down.clone().multiplyScalar(0.4).add(right.clone().multiplyScalar(1)).add(fwd.clone().multiplyScalar(-0.35));
  // chân: nằm sấp thì duỗi thẳng theo thân (mặc định); ngồi dậy thì đùi ra trước
  const sitK = smooth(t, C.sitB - 0.2, C.sitB + 0.4);
  if (sitK > 0) for (const side of ["Left", "Right"]) {
    const up = primary[side + "UpLeg"], leg = primary[side + "Leg"], foot = primary[side + "Foot"]; if (!up || !leg || !foot) continue;
    const hip = wpos(up);
    const knee = hip.clone().add(down.clone().multiplyScalar(0.44 * (1 - sitK))).add(fwd.clone().multiplyScalar(0.44 * sitK)).add(right.clone().multiplyScalar((side === "Left" ? -0.05 : 0.05) * sitK));
    const tmp = new THREE.Object3D(); void tmp; void knee; void foot;
  }
  place(L, pL, poleL);
  place(R, pR, poleR);
  syncDup();
  g.updateMatrixWorld(true);
  // đèn pin trong bàn tay phải (thân nằm trong vòng ngón, đầu đèn về phía ngón cái)
  const palm = refPt(R);
  const axis = aim;
  const grab = palm.clone().add(axis.clone().multiplyScalar(-0.01)).add(nrm(camDir(0, 0.6, 0.4)).multiplyScalar(-0.012));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
  fref.m.compose(grab, q, new THREE.Vector3(1, 1, 1));
  fref.on = kF > 0.05;
  const on = t >= C.click;
  fref.i = on ? 38 * (t >= 19.9 && t < 19.97 ? 0.3 : 1) : 0;
  fref.lp.copy(grab).add(axis.clone().multiplyScalar(0.17));
  fref.lt.copy(grab).add(axis.clone().multiplyScalar(6));
  return <primitive object={g} />;
};

// ---------------------------------------------------------------- khung chính
export const ColumnP1Raw: React.FC<{ at?: number; probe?: number[]; zoom?: number }> = ({ at, probe }) => {
  const assets = useAssets();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / COL_FPS;
  const fref = useMemo<FlashRef>(() => ({ m: new THREE.Matrix4(), on: false, lp: new THREE.Vector3(), lt: new THREE.Vector3(), i: 0 }), []);
  return (
    <AbsoluteFill style={{ background: "#050605" }}>
      {assets && <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.03, far: 120 }}>
        <CameraRig t={t} />
        <hemisphereLight args={["#6b7a72", "#0c0d0c", 0.35]} />
        <Cell t={t} conc={assets.conc} lookA={assets.lookA} lookB={assets.lookB} />
        <Abel t={t} src={assets.abel} knifeSrc={assets.knife} />
        <BodyRig t={t} src={assets.body} fref={fref} />
        <Flashlight fref={fref} />
      </ThreeCanvas>}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
