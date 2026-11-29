// Ổ khoá điện + chùm chìa khoá (dùng chung: C08b–C08c trong Lot.tsx, C09–C14 trong Drive.tsx để chìa vẫn cắm trong ổ khi xe chạy)
import { useMemo } from "react";
import * as THREE from "three";
import { canvasTex } from "./Scene";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
type KT = { t: number; keyIn: number; crankA: number; fobPress: number };
export const IGN_CAB: V3 = [-0.11, 0.86, -0.455]; // ổ khoá trên mặt táp-lô, bên phải vô lăng (hệ Cruiser)
export const ignFrame = () => {
  return { c: new THREE.Vector3(...IGN_CAB), n: new THREE.Vector3(0, 0.25, 1).normalize() };
};
export const Ignition: React.FC<KT & { angle: number }> = ({ t, keyIn, crankA, fobPress, angle }) => {
  const { c, n } = ignFrame();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  const inserted = t >= keyIn;
  const ignTex = useMemo(() => canvasTex(256, 256, (cx) => {
    cx.clearRect(0, 0, 256, 256); cx.fillStyle = "rgba(210,225,240,.75)"; cx.font = "bold 20px 'DejaVu Sans'"; cx.textAlign = "center";
    ["OFF", "ACC", "ON", "START"].forEach((w, i) => { const a = -Math.PI / 2 + deg(-35 + i * 30); cx.save(); cx.translate(128 + 104 * Math.cos(a), 128 + 104 * Math.sin(a)); cx.rotate(a + Math.PI / 2); cx.fillText(w, 0, 7); cx.restore(); });
  }), []);
  return (
    <group position={[c.x, c.y, c.z]} quaternion={q}>
      {/* ổ khoá trên ốp trụ lái bên phải: vành crôm + mặt số OFF/ACC/ON/START sáng mờ */}
      <mesh position={[0, 0, -0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.045, 0.05, 28]} /><meshStandardMaterial color="#1a1b1d" roughness={0.6} /></mesh>
      <mesh position={[0, 0, 0.006]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.024, 0.026, 0.012, 28]} /><meshStandardMaterial color="#b9bcc1" metalness={1} roughness={0.25} /></mesh>
      <mesh position={[0, 0, 0.0125]}><circleGeometry args={[0.019, 24]} /><meshStandardMaterial color="#2a2c2f" metalness={0.8} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.0128]}><planeGeometry args={[0.004, 0.022]} /><meshBasicMaterial color="#050505" /></mesh>
      <mesh position={[0, 0, 0.0051]}><ringGeometry args={[0.027, 0.038, 32]} /><meshBasicMaterial map={ignTex} transparent toneMapped={false} /></mesh>
      {inserted && <group position={[0, 0, 0.03]} rotation={[0, 0, -angle]}><KeyBunch t={t} mode="ign" keyIn={keyIn} crankA={crankA} fobPress={fobPress} /></group>}
    </group>
  );
};
// chùm chìa khoá: chìa xe (đầu nhựa đen) + điều khiển + 2 chìa nhỏ trên vòng. Gốc = đầu chìa xe (chỗ ngón kẹp), lưỡi chìa theo -z.
export const KeyBunch: React.FC<KT & { mode: "hand" | "ign" }> = ({ t, mode, keyIn, crankA, fobPress }) => {
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b9b3a6", metalness: 1, roughness: 0.3 }), []);
  const blackP = useMemo(() => new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.5 }), []);
  const sw = mode === "ign" ? 0.35 * Math.sin((t - keyIn) * 9) * Math.exp(-(t - keyIn) * 1.2) + (t > crankA ? 0.04 * Math.sin(t * 40) : 0) : 0;
  return (
    <group>
      {/* chìa xe: lưỡi 4 cm + đầu nhựa đen 3,4 × 3 cm, mặt phẳng đầu chìa đứng dọc (kẹp giữa ngón cái và đốt ngón trỏ) */}
      <mesh position={[0, 0, -0.04]} material={metal}><boxGeometry args={[0.0022, 0.009, 0.045]} /></mesh>
      <mesh position={[0, 0, 0.0]} material={blackP} geometry={keyHeadGeo} />
      <group position={[0, 0, 0.022]} rotation={[0, 0, Math.PI / 2]}><group rotation={[mode === "ign" ? -1.2 + sw : 0, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.012]} material={metal}><torusGeometry args={[0.014, 0.0018, 8, 24]} /></mesh>
        {/* điều khiển mở khoá: 2 nút */}
        <group position={[0.012, 0, 0.045]} rotation={[0, deg(20), 0]}>
          <mesh material={blackP}><boxGeometry args={[0.03, 0.012, 0.055]} /></mesh>
          <mesh position={[0, 0.0065, -0.01]}><boxGeometry args={[0.016, 0.002, 0.012]} /><meshStandardMaterial color="#3a3d42" roughness={0.6} /></mesh>
          <mesh position={[0, 0.0065, 0.008]}><boxGeometry args={[0.016, 0.002, 0.012]} /><meshStandardMaterial color="#3a3d42" roughness={0.6} /></mesh>
          {mode === "hand" && t > fobPress && t < fobPress + 0.5 && <mesh position={[0, 0.0066, 0.021]}><circleGeometry args={[0.002, 8]} /><meshBasicMaterial color="#ff3020" toneMapped={false} /></mesh>}
        </group>
        <group position={[-0.01, 0, 0.03]} rotation={[0, deg(-30), 0]}>
          <mesh position={[0, 0, 0.02]} material={metal}><boxGeometry args={[0.008, 0.0018, 0.04]} /></mesh>
        </group>
      </group></group>
    </group>
  );
};
const keyHeadGeo = (() => { const g = new THREE.BoxGeometry(0.008, 0.034, 0.03); return g; })();
