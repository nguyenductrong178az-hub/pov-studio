// Xe tuần tra Crown Victoria (car_police.fbx, chủ kênh gửi 28.11.2026) dùng chung cho C08b (Lot.tsx) và C09–C14 (Drive.tsx).
// Hệ xe: mũi xe +z, cửa lái +x, gốc = tâm đáy xe. Vật liệu tô theo vị trí trong hệ xe (uInv = nghịch đảo ma trận thế giới của gốc xe).
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvasTex } from "./Scene";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
let _fab: THREE.Texture | null = null, _gr: THREE.Texture | null = null;
const fabricTex = () => (_fab ??= canvasTex(256, 256, (c) => { c.fillStyle = "#8a8a8a"; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 3) for (let x = 0; x < 256; x += 3) { const v = 120 + rnd(x * 7 + y) * 40; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 2, 2); } }));
const grilleTex = () => (_gr ??= canvasTex(128, 128, (c) => { c.fillStyle = "#1b1c1e"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#060606"; for (let y = 6; y < 128; y += 8) for (let x = 6; x < 128; x += 8) { c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); } }));


// Xe: Crown Victoria (car_police.fbx, chủ kênh gửi 28.11.2026), tỉ lệ thật 0.0081 (dài 5,4 m), mũi xe +z, cửa lái +x.
export const POLICE_S = 0.0081;
// cửa lái trước: mép trước z 1.125 (sau vòm bánh trước), mép sau z -0.215 (trụ B), đáy 0.22, khung kính trên 1.335; vỏ ngoài x ≈ 0.945
export const DOOR = { x0: 0.72, x1: 1.3, y0: 0.22, y1: 1.335, z0: -0.215, z1: 1.125, hx: 0.93, hz: 1.1, open: deg(46) }; // mở 46°: đủ rộng để chui vào, và ngồi trong còn với tới thanh kéo
export const HANDLE_L: V3 = [0.972, 0.84, -0.07]; // tay nắm lật của chính mô hình Crown Vic (hốc dưới nắp tay nắm), ngón luồn từ dưới lên
export const DH_OFF: V3 = [0.07, -0.1, -0.18]; // ốp trong cửa: dời theo cửa Crown Vic (rộng hơn, thấp hơn xe cũ)
export const INNER_L: V3 = [0.705 + DH_OFF[0], 0.952 + DH_OFF[1], 0.42 + DH_OFF[2]]; // tâm thanh kéo phía trong (trên bệ tì tay), cách ốp cửa 3,5 cm

// Crown Vic: bỏ khung rig (WGT-*), mặt đất "Plane", nội thất đơn giản (dùng nội thất Cruiser); tỉ lệ cố định, đặt tâm đáy xe về gốc
export const prepPolice = (src: THREE.Group) => {
  const kill: THREE.Object3D[] = [];
  src.traverse((o) => { if (o.name.startsWith("WGT-") || o.name === "Plane" || o.name === "interior" || (o as THREE.Light).isLight || (o as THREE.Camera).isCamera) kill.push(o); }); // mô hình kèm 4 đèn 1000 W + camera của Blender
  kill.forEach((o) => o.parent?.remove(o));
};
export const fitPolice = (g: THREE.Object3D) => {
  g.scale.setScalar(POLICE_S);
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g);
  const c = bb.getCenter(new THREE.Vector3());
  g.position.set(-c.x, -bb.min.y, -c.z);
  const w = new THREE.Group(); w.add(g); return w;
};

// các mặt phẳng hộp cửa (hệ xe), pháp tuyến hướng VÀO trong hộp
export const doorPlanesLocal = () => {
  const cn = new THREE.Vector3(0, -0.7, -0.41).normalize(); // vát góc trên-trước theo trụ A (kính chắn gió từ z 1.0 / y 0.94 lên z 0.3 / y 1.35)
  return [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -DOOR.x0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), DOOR.x1),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -DOOR.y0), new THREE.Plane(new THREE.Vector3(0, -1, 0), DOOR.y1),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), -DOOR.z0), new THREE.Plane(new THREE.Vector3(0, 0, -1), DOOR.z1),
    new THREE.Plane(cn, -cn.dot(new THREE.Vector3(0, 0.95, 1.0))),
  ];
};
export type CarState = { lamps: number; tail: number; amber: number; mix?: number };
export const makeCarMats = (planes: THREE.Plane[], inter: boolean, isDoor: boolean, state: CarState, lampMats: { m: THREE.Material; kind: keyof CarState }[], inv: { value: THREE.Matrix4 }) => {
  const clip = { clippingPlanes: planes, clipIntersection: inter };
  // sơn đen trắng: cửa + trần trắng, capô / cốp / chắn bùn đen (tô theo vị trí trong hệ xe)
  const paint = new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.1, ...clip });
  paint.onBeforeCompile = (sh) => {
    sh.uniforms.uInv = inv;
    sh.uniforms.uAll = { value: isDoor ? 1 : 0 };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uInv;\nvarying vec3 vCarP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvCarP = (uInv * modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uAll;\nvarying vec3 vCarP;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat wht = max(uAll, max(step(-1.15, vCarP.z) * step(vCarP.z, 1.13), step(0.98, vCarP.y) * step(-1.7, vCarP.z) * step(vCarP.z, 0.95)));\ndiffuseColor.rgb = mix(vec3(0.010, 0.011, 0.012), vec3(0.80, 0.80, 0.78), wht);");
  };
  paint.customProgramCacheKey = () => `police-cv-${isDoor ? 1 : 0}`;
  const chrome = new THREE.MeshStandardMaterial({ color: "#b4b8bd", metalness: 1, roughness: 0.22, ...clip });
  const black = new THREE.MeshStandardMaterial({ color: "#0e0f10", roughness: 0.55, metalness: 0.2, ...clip });
  const rubber = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.85, ...clip });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#0a0d10", roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.3, depthWrite: false, ...clip });
  glass.userData.glass = true; // Lot.tsx (C14b–C16) hạ độ loá của kính khi có đèn xe phía trước
  const lamp = new THREE.MeshBasicMaterial({ color: "#fff3dc", toneMapped: false, ...clip });
  const amber = new THREE.MeshStandardMaterial({ color: "#c07a20", emissive: "#ff9a20", emissiveIntensity: 0, roughness: 0.3, ...clip });
  const red = new THREE.MeshStandardMaterial({ color: "#5a0a0a", emissive: "#ff1a1a", emissiveIntensity: 0, roughness: 0.3, ...clip });
  const plate = new THREE.MeshStandardMaterial({ color: "#d8d8d8", roughness: 0.4, ...clip });
  lampMats.push({ m: lamp, kind: "lamps" }, { m: amber, kind: "amber" }, { m: red, kind: "tail" });
  void state;
  const byName: Record<string, THREE.Material> = {
    "Material #25": paint, "Material #36": chrome, "Material #26": chrome, "Material #37": chrome, "Material #28": chrome,
    "Material #29": black, "Material #30": black, "Material #32": chrome, "Material #27": rubber,
    "Material #38": glass, "Material #31": glass, "Material #40": lamp, "Material #35": lamp, "Material #34": lamp,
    "Material #33": amber, "Material #39": red,
  };
  // đèn pha / đèn hậu chung một vật liệu trong mô hình → tô theo vị trí: mũi xe (+z) trắng, đuôi xe đỏ
  const lampU = { uLamp: { value: 0 }, uTail: { value: 0 }, uInv: inv };
  const lampMix = new THREE.MeshStandardMaterial({ color: "#d8d4cc", roughness: 0.15, metalness: 0.1, ...clip });
  lampMix.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, lampU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uInv;\nvarying vec3 vCarP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvCarP = (uInv * modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLamp;\nuniform float uTail;\nvarying vec3 vCarP;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nif (vCarP.z < 0.0) diffuseColor.rgb = vec3(0.35, 0.02, 0.02);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance = vCarP.z > 0.0 ? vec3(1.0, 0.95, 0.85) * 3.0 * uLamp : vec3(1.0, 0.06, 0.05) * 1.8 * uTail;");
  };
  lampMix.customProgramCacheKey = () => "police-lampmix";
  lampMix.userData.u = lampU;
  lampMats.push({ m: lampMix, kind: "mix" });
  // giàn đèn trên trần: nửa trái đỏ, nửa phải xanh (tắt)
  const bar = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.88, ...clip });
  bar.onBeforeCompile = (sh) => {
    sh.uniforms.uInv = inv;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uInv;\nvarying vec3 vCarP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvCarP = (uInv * modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCarP;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = vCarP.x > 0.0 ? vec3(0.35, 0.03, 0.04) : vec3(0.03, 0.06, 0.38);");
  };
  bar.customProgramCacheKey = () => "police-lightbar";
  const cvName: Record<string, THREE.Material> = {
    "Material.004": paint, glass, body: black, "Material.003": lampMix, "Material.006": plate, "Material.005": chrome,
    wheel: rubber, brake: black, Material: black, "roof lights": bar,
  };
  const inside = new THREE.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.95, side: THREE.BackSide, ...clip }); // mặt trong vỏ: ốp trần, ốp cửa
  return { conv: (old: THREE.Material) => cvName[old.name] ?? paint, inside };
};
export const buildCarCopy = (src: THREE.Group, planes: THREE.Plane[], inter: boolean, isDoor: boolean, state: CarState, lampMats: { m: THREE.Material; kind: keyof CarState }[], inv: { value: THREE.Matrix4 }) => {
  const g = src.clone(true);
  const { conv, inside } = makeCarMats(planes, inter, isDoor, state, lampMats, inv);
  const extra: THREE.Mesh[] = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    m.castShadow = false; m.receiveShadow = false;
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
    if (m.name === "CrownVicBody") extra.push(m);
  });
  for (const m of extra) m.add(new THREE.Mesh(m.geometry, inside));
  return fitPolice(g);
};
export const useDecalTex = () => useMemo(() => canvasTex(1024, 384, (c) => {
  c.clearRect(0, 0, 1024, 384);
  // ngôi sao 7 cánh (huy hiệu sheriff) + chữ
  const star = (cx: number, cy: number, R: number) => {
    c.beginPath();
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 7, r = i % 2 ? R * 0.48 : R; c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    c.closePath(); c.fill();
  };
  c.fillStyle = "#b08a2e"; star(170, 190, 140);
  c.fillStyle = "#1a1a1a"; c.beginPath(); c.arc(170, 190, 46, 0, 7); c.fill();
  c.fillStyle = "#b08a2e"; c.font = "bold 30px 'DejaVu Sans'"; c.textAlign = "center"; c.fillText("3", 170, 201);
  c.fillStyle = "#121212"; c.textAlign = "left"; c.font = "bold 128px 'DejaVu Sans'"; c.fillText("SHERIFF", 330, 220);
  c.font = "bold 44px 'DejaVu Sans'"; c.fillText("COUNTY OF LANE", 336, 290);
}), []);

// phần cứng cửa lái (hệ xe, đi theo cánh cửa): tay nắm ngoài, ốp trong, bệ tì tay, thanh kéo, cụm nút kính, loa, hộc
export const DoorHardware: React.FC = () => {
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2b2e", roughness: 0.85 }), []);
  const trimD = useMemo(() => new THREE.MeshStandardMaterial({ color: "#17181a", roughness: 0.7 }), []);
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ map: fabricTex(), color: "#55565a", roughness: 1 }), []);
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a8acb2", metalness: 1, roughness: 0.3 }), []);
  const H = HANDLE_L, I = INNER_L;
  return (
    <group>
      {/* tay nắm ngoài: dùng tay nắm lật có sẵn trên vỏ Crown Vic */}
      <group position={DH_OFF}>
      {/* ốp trong: tấm dưới nhựa, giữa vải, viền trên */}
      <mesh position={[0.775, 0.62, 0.5]} material={trim} geometry={rbox(0.04, 0.34, 1.08, 0.015)} />
      <mesh position={[0.77, 0.86, 0.5]} material={cloth} geometry={rbox(0.035, 0.16, 1.08, 0.012)} />
      <mesh position={[0.765, 1.0, 0.5]} material={trimD} geometry={rbox(0.05, 0.06, 1.1, 0.02)} />
      {/* bệ tì tay đệm */}
      <mesh position={[0.72, 0.86, 0.38]} material={trim} geometry={rbox(0.1, 0.06, 0.5, 0.025)} />
      {/* thanh kéo (cầm khi đóng cửa) + 2 chân bắt vào ốp */}
      {/* tay kéo đứng (như bản v4 đã duyệt) */}
      <mesh position={[I[0] - DH_OFF[0], I[1] - DH_OFF[1], I[2] - DH_OFF[2]]} ><capsuleGeometry args={[0.013, 0.13, 4, 12]} /><primitive object={trimD} attach="material" /></mesh>
      {[-0.07, 0.07].map((dz) => <mesh key={dz} position={[I[0] - DH_OFF[0] + 0.028, I[1] - DH_OFF[1], I[2] - DH_OFF[2] + dz]} material={trimD}><boxGeometry args={[0.06, 0.024, 0.022]} /></mesh>)}
      {/* cụm nút kính + khoá trên bệ tì tay */}
      <mesh position={[0.71, 0.895, 0.62]} material={trimD} geometry={rbox(0.06, 0.012, 0.12, 0.005)} />
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0.7 + (i % 2) * 0.022, 0.903, 0.585 + Math.floor(i / 2) * 0.04]}><boxGeometry args={[0.016, 0.008, 0.024]} /><meshStandardMaterial color="#0a0a0b" roughness={0.5} /></mesh>)}
      {/* tay mở cửa crôm + loa + hộc chứa đồ */}
      <mesh position={[0.755, 0.97, 0.78]} material={chrome}><boxGeometry args={[0.012, 0.03, 0.09]} /></mesh>
      <mesh position={[0.753, 0.6, 0.85]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.07, 24]} /><meshStandardMaterial map={grilleTex()} roughness={0.8} /></mesh>
      <mesh position={[0.74, 0.5, 0.35]} material={trimD} geometry={rbox(0.05, 0.1, 0.5, 0.02)} />
      </group>
    </group>
  );
};

// vỏ xe nguyên khối (không tách cửa) cho cảnh lái C09–C14: "world" = ma trận gốc hệ xe trong cảnh
export const PoliceShell: React.FC<{ src: THREE.Group; world: THREE.Matrix4; lamps: number }> = ({ src, world, lamps }) => {
  const lampMats = useMemo(() => [] as { m: THREE.Material; kind: keyof CarState }[], []);
  const inv = useMemo(() => ({ value: new THREE.Matrix4() }), []);
  const body = useMemo(() => {
    prepPolice(src);
    return buildCarCopy(src, [], false, false, { lamps: 0, tail: 0, amber: 0 }, lampMats, inv);
  }, [src, lampMats, inv]);
  inv.value.copy(world).invert();
  for (const { m, kind } of lampMats) if (kind === "mix") { m.userData.u.uLamp.value = lamps; m.userData.u.uTail.value = lamps; }
  return (
    <group matrixAutoUpdate={false} matrix={world}>
      <primitive object={body} />
      <DoorHardware />
    </group>
  );
};
