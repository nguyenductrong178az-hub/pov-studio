// Ảnh thử mô hình xe cảnh sát mới (car_police.fbx): tô màu theo vật liệu để nhận diện các phần
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useRemy } from "./Office";

const COLORS: Record<string, string> = {
  "Material.004": "#707070", glass: "#3070ff", "Material.003": "#ff4040", "Material.006": "#40ff40",
  "Material.001": "#ffb040", Material: "#ff40ff", "roof lights": "#40ffff", body: "#ffff00", wheel: "#303030", "Material.005": "#808080", brake: "#555",
};

export const prepPolice = (src: THREE.Group, tint = true) => {
  const g = src.clone(true);
  const kill: THREE.Object3D[] = [];
  g.traverse((o) => { if (o.name.startsWith("WGT-") || o.name === "Plane") kill.push(o); });
  kill.forEach((o) => o.parent?.remove(o));
  if (tint) g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const conv = (x: THREE.Material) => new THREE.MeshStandardMaterial({ color: COLORS[x.name] ?? "#888", roughness: 0.6, side: THREE.DoubleSide, transparent: x.name === "glass", opacity: x.name === "glass" ? 0.35 : 1 });
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
  });
  return g;
};

const VIEWS: { p: [number, number, number]; l: [number, number, number]; fov: number }[] = [
  { p: [7, 2.5, 5], l: [0, 0.7, 0], fov: 35 },      // 3/4 trước, bên lái (+x)
  { p: [7.5, 1.0, 0], l: [0, 0.8, 0], fov: 35 },    // ngang bên lái
  { p: [-6, 3, -6], l: [0, 0.7, 0], fov: 35 },      // 3/4 sau bên phụ
  { p: [0.37, 1.15, -0.35], l: [0.37, 0.95, 1.5], fov: 95 }, // mắt người lái nhìn tới
  { p: [0, 9, 0.01], l: [0, 0, 0], fov: 40 },       // từ trên xuống
  { p: [2.2, 1.3, 0.3], l: [0.3, 0.9, 0.1], fov: 70 }, // qua cửa lái nhìn vào trong
];

const Cam: React.FC<{ v: number }> = ({ v }) => {
  const { camera } = useThree();
  const V = VIEWS[v];
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...V.p); c.fov = V.fov; c.updateProjectionMatrix(); c.lookAt(...V.l);
  return null;
};

// mặt bên lái nhìn trực giao từ +x, lưới 10 cm, hộp cửa cũ (đỏ)
const SideCam: React.FC = () => {
  const { camera, set, size } = useThree();
  const cam = useMemo(() => { const c = new THREE.OrthographicCamera(-3.2, 3.2, 1.8, -1.8, 0.1, 50); c.position.set(10, 0.9, 0); c.lookAt(0, 0.9, 0); return c; }, []);
  React.useLayoutEffect(() => { set({ camera: cam }); }, [cam, set]);
  void camera; void size;
  return null;
};
const SideGrid: React.FC = () => {
  const lines = useMemo(() => {
    const pts: number[] = [];
    for (let z = -3; z <= 3.001; z += 0.1) pts.push(3, 0, z, 3, 1.8, z);
    for (let y = 0; y <= 1.8001; y += 0.1) pts.push(3, y, -3, 3, y, 3);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); return g;
  }, []);
  const box = useMemo(() => { const D = { y0: 0.45, y1: 1.45, z0: -0.12, z1: 1.13 }; const pts = [D.z0, D.y0, D.z1, D.y0, D.z1, D.y0, D.z1, D.y1, D.z1, D.y1, D.z0, D.y1, D.z0, D.y1, D.z0, D.y0]; const a: number[] = []; for (let i = 0; i < pts.length; i += 2) a.push(3.2, pts[i + 1], pts[i]); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return g; }, []);
  return <>
    <lineSegments geometry={lines}><lineBasicMaterial color="#5a7080" transparent opacity={0.5} /></lineSegments>
    <lineSegments geometry={box}><lineBasicMaterial color="#ff2020" /></lineSegments>
  </>;
};

export const CarTest: React.FC<{ scale?: number; tint?: boolean; old?: boolean; side?: boolean }> = ({ scale = 0.0081, tint = true, old = false, side = false }) => {
  const f = useCurrentFrame();
  const v = Math.min(VIEWS.length - 1, Math.floor(f / 4));
  const src = useRemy(old ? "mile14/car.fbx" : "mile14/car_police.fbx");
  const car = useMemo(() => {
    if (!src) return null;
    const g = prepPolice(src, tint);
    const w = new THREE.Group(); w.add(g);
    g.scale.setScalar(scale);
    g.updateMatrixWorld(true);
    if (old) { const b0 = new THREE.Box3().setFromObject(g); g.scale.multiplyScalar(4.45 / b0.getSize(new THREE.Vector3()).z); g.updateMatrixWorld(true); }
    const bb = new THREE.Box3().setFromObject(g);
    const c = bb.getCenter(new THREE.Vector3());
    g.position.set(-c.x, -bb.min.y, -c.z);
    return w;
  }, [src, scale, tint]);
  return (
    <AbsoluteFill style={{ background: "#202830" }}>
      {car && <ThreeCanvas width={1920} height={1080} camera={{ fov: 35, near: 0.02, far: 200 }}>
        {side ? <SideCam /> : <Cam v={v} />}
        {side && <SideGrid />}
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 8, 6]} intensity={2} />
        <directionalLight position={[-6, 4, -5]} intensity={1} />
        <gridHelper args={[10, 20]} />
        <primitive object={car} />
      </ThreeCanvas>}
    </AbsoluteFill>
  );
};
