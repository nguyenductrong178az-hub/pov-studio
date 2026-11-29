// Mile 14 · Tập 1 · C09–C12 (clip riêng, ~10 s): trong xe tuần tra trên đường hạt 9, 2:17 AM, mưa.
// C09: xe lao trên đường đất, đèn pha quét cột mốc "12". C10: lề phải có chiếc VAN tối màu tắt hết đèn,
// TÔI giảm tốc, quay đầu nhìn theo. C11: liếc xuống radio trên vai trái (đèn xanh), Mari trả lời.
// C12: nhìn lại sang phải: trong cabin van, màn hình điện thoại sáng lên soi một bàn tay, rồi tắt.
// Toạ độ thế giới (m): đường chạy theo -z, xe tuần tra ở x = 0 (làn phải), van đỗ lề phải x = 2.55.
// Đôi tay: thân Remy (Mixamo) như Office.tsx, ngồi ghế lái, hai tay nắm vô lăng (IK hai đoạn).
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SceneWorld, useSceneAssets, setSceneWalk, MY_CAR } from "./Scene";
import { RAW_HFOV, canvasTex, shrinkTex, skinTex, stripExtras, useMud, useBark, useGlow } from "./Scene";
import { Arm, aim, grip, solveArm, useRemy, wpos } from "./Office";
import { PoliceShell } from "./PoliceCar";
import { Ignition } from "./Keys";

export const DRIVE_FPS = 30;
export const DRIVE_DURATION_S = 10.0;
// C13–C14 (clip riêng thứ hai): thời gian thế giới chạy tiếp từ 10,0 s → 17,7 s
export const DRIVE2_START_S = 10.0, DRIVE2_DURATION_S = 7.7;
type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number, a: number, b: number) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const VFOV = (2 * Math.atan(Math.tan(deg(RAW_HFOV / 2)) * (9 / 16)) * 180) / Math.PI;
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);

// ---------------------------------------------------------------- thời gian (s) — scripts/mile14_c09_assets.py đọc khối này bằng regex
export const DTL = {
  post: 0.9,                        // C09: cột mốc 12 lướt qua bên phải
  me10: [1.3, 5.17] as const,       // "Van on the shoulder. Mile twelve. No lights."
  slowA: 1.3, slowB: 3.5,           // phanh: 13 m/s → bò 0,8 m/s cạnh van
  radioA: 5.15, radioB: 5.6,        // C11: liếc xuống radio trên vai trái
  squelch: 5.3,                     // tiếng rè ngắn trước câu (đèn xanh sáng)
  mari11: [5.55, 8.14] as const,    // "Nobody reported a van out there."
  backA: 8.1, backB: 8.6,           // C12: nhìn lại sang cửa sổ phải
  phoneA: 8.75, phoneB: 9.55,       // màn hình điện thoại trong cabin van sáng → tắt
  wipes: [0.1, 8.2, 16.65] as const, // cần gạt nước quét (lên 0,45 s, về 0,45 s)
  // ---- C13–C14 (giây theo đồng hồ chung; clip thứ hai bắt đầu ở DRIVE2_START_S)
  squeezeA: 10.0, squeezeB: 10.45,  // C13: tay trái siết vô lăng, mắt liếc xuống bàn tay
  me13: [10.15, 13.62] as const,    // "Someone's inside. I saw a phone light up."
  goA: 10.6, goB: 13.6,             // tăng tốc rời chiếc van: 0,8 → 9 m/s
  mirA: 13.45, mirB: 13.85,         // C14: ngước lên gương chiếu hậu
  vanOn: 13.95, vanOff: 15.05,      // đèn pha van bật sáng, đứng yên ~1 s, tắt phụt
  me14: [14.3, 16.42] as const,     // "It just turned its lights on." (thì thầm)
};
const WIPE_UP = 0.45, WIPE_MAX = deg(100);
// đồng hồ chung của cả chuỗi C08b → C14 (0 = khung đầu C09): C08b = −23,17…−4,5 s, C08c = −4,5…0 s.
// Mọi lượt gạt nước của chuỗi (để giọt mưa trên kính liền mạch qua các điểm nối clip)
export const SEQ_C08B0 = -23.1667;
export const WIPES_ABS = [17.5 + SEQ_C08B0, 20.55 + SEQ_C08B0, ...DTL.wipes, 17.7 + 0.35] as const; // C08b 17,5 s · C08c · C09–C14 · C14b (ATL.aWipe trong Lot.tsx)

// ---------------------------------------------------------------- chuyển động xe
export const speedAt = (t: number) => lerp(lerp(13, 0.8, smooth(t, DTL.slowA, DTL.slowB)), 9, smooth(t, DTL.goA, DTL.goB));
const S_TABLE = (() => { const out: number[] = [0]; let s = 0; for (let i = 1; i <= 240 * 19; i++) { s += speedAt((i - 0.5) / 240) / 240; out.push(s); } return out; })();
const distAt = (t: number) => { const f = Math.max(0, t) * 240, i = Math.min(S_TABLE.length - 2, Math.floor(f)); return lerp(S_TABLE[i], S_TABLE[i + 1], f - i); };
export const carZ = (t: number) => -distAt(t);
function distAtRaw(t: number) { return distAt(t); }
export const EYE_L: V3 = [-0.37, 1.17, 0.05]; // mắt trong hệ xe (ghế lái bên trái)
const ROAD_X = -1.3, ROAD_W = 7.2;
const MILEPOST: V3 = [2.35, 0, carZ(DTL.post) - 0.3];
const VAN_X = 2.55, VAN_YAW = deg(-2);
const VAN_Z = carZ(8.9) + EYE_L[2] + 1.17 - 0.7; // cửa sổ cabin van (z cục bộ -1.17) ở trước mắt TÔI ~0,7 m lúc C12 (tránh lưng ghế phụ che)
const VAN_WIN: V3 = [VAN_X - 1.0, 1.42, VAN_Z - 1.17];
let PART2 = false; // clip thứ hai (C13–C14): gương phản chiếu thật, đèn van, rừng dài hơn
const MIRROR: V3 = [0.02, 1.27, -0.26]; // gương chiếu hậu (hệ xe), sát mép trên kính chắn gió Crown Vic
// Crown Vic (car_police.fbx) bọc quanh cabin: gốc hệ xe mô hình = (0, 0, CV_Z) trong hệ cabin, quay 180°
export const CV_Z = 0.09;
const CV_WS = { b: [0, 0.945, CV_Z - 1.0] as V3, a: Math.atan2(0.7, 0.41), k: Math.hypot(0.7, 0.41) / Math.hypot(0.41, 0.46) }; // kính chắn gió: chân z 1.0 / y 0.94, đỉnh z 0.3 / y 1.35 (hệ xe mô hình)
// ---------------------------------------------------------------- C14b–C16 (dựng trong Lot.tsx, chế độ "arrive"): rời đường hạt 9, rẽ phải vào đường đất
// trong rừng, dừng sau bán tải. Đường xe tính ở đây (hệ thế giới Drive) để C09–C14 cũng thấy đúng lối rẽ + bán tải phía trước.
export const ARR_T0 = 17.7;   // đồng hồ Drive ở khung đầu C14b (= ngay sau khung cuối C14)
export const ARR_END = 10.8;  // C14b–C14d dài 10,8 s; C15 bắt đầu ở ARR_T0 + ARR_END
const ARR_S1 = 5, ARR_R = 7, ARR_RAMP = 1.5, ARR_S2 = ARR_S1 + ARR_RAMP + (Math.PI / 2) * ARR_R;
export const arrSpeed = (u: number) => 9 - 4.5 * smooth(u, 0.15, 1.2) - 0.7 * smooth(u, 2.6, 3.2) - 3.8 * smooth(u, 3.9, 5.7); // m/s, dừng hẳn ở 5,7 s
export const arrKappa = (s: number) => Math.min(smooth(s, ARR_S1, ARR_S1 + ARR_RAMP), 1 - smooth(s, ARR_S2 - ARR_RAMP, ARR_S2)); // độ cong (phải) / (1/R)
const ARR_PATH = (() => {
  // gốc hệ mô hình xe (tâm đáy, mũi +z cục bộ): lúc đầu = xe C14 (mũi về −z thế giới)
  const out: { x: number; z: number; psi: number; s: number }[] = [];
  let x = 0, z = -distAtRaw(ARR_T0) + CV_Z, psi = Math.PI, s = 0; const dt = 1 / 240;
  for (let i = 0; i <= 16 * 240; i++) {
    out.push({ x, z, psi, s });
    const u = i * dt, ds = Math.max(0, arrSpeed(u + dt / 2)) * dt;
    psi -= (arrKappa(s + ds / 2) / ARR_R) * ds; x += Math.sin(psi) * ds; z += Math.cos(psi) * ds; s += ds;
  }
  return out;
})();
export const arrPose = (u: number) => {
  const f = Math.min(1, Math.max(0, u / 16)) * (ARR_PATH.length - 1), i = Math.min(ARR_PATH.length - 2, Math.floor(f)), k = f - i;
  const a = ARR_PATH[i], b = ARR_PATH[i + 1];
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), psi: lerp(a.psi, b.psi, k), s: lerp(a.s, b.s, k) };
};
export const arrPoseM = (u: number) => { const p = arrPose(u); return new THREE.Matrix4().makeTranslation(p.x, 0, p.z).multiply(new THREE.Matrix4().makeRotationY(p.psi)); };
// thế giới C15 (Scene.tsx) đặt sao cho chỗ xe dừng = MY_CAR (mũi về −z của C15); nâng 4 mm khỏi mặt đường hạt 9
export const W_SCENE = new THREE.Matrix4().makeTranslation(0, 0.004, 0).multiply(arrPoseM(15)).multiply(
  new THREE.Matrix4().makeTranslation(MY_CAR.x, 0, MY_CAR.z).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).invert());
const W_SCENE_INV = W_SCENE.clone().invert();
const toScene = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(W_SCENE_INV);
const ROAD_EDGE_R = -1.3 + 7.2 / 2; // mép phải đường hạt 9 (= ROAD_X + ROAD_W / 2)
export const SCENE_ZMAX = (() => { const p = arrPose(15); return toScene(ROAD_EDGE_R, p.z).z; })(); // đường đất C15 dừng ở mép đường hạt 9
export const ROAD_GAP_R = (() => { const a = new THREE.Vector3(-20, 0, SCENE_ZMAX).applyMatrix4(W_SCENE).z, b = new THREE.Vector3(20, 0, SCENE_ZMAX).applyMatrix4(W_SCENE).z; return [Math.min(a, b), Math.max(a, b)] as [number, number]; })();
export const cullForRoad = (x: number, z: number) => { const p = toScene(x, z); return Math.abs(p.x) < 20 && p.z < SCENE_ZMAX + 3 && p.z > -60; };
// thế giới C15 trong hệ Drive (dùng ở C09–C14 lẫn Lot.tsx): tS = giây của C15 (0 = khung đầu C15)
export const ForestRoadWorld: React.FC<{ tS: number; assets: NonNullable<ReturnType<typeof useSceneAssets>> }> = ({ tS, assets }) => {
  setSceneWalk(true);
  return <group matrixAutoUpdate={false} matrix={W_SCENE}><SceneWorld t={tS} assets={assets} zMax={SCENE_ZMAX} /></group>;
};
const MIC_L: V3 = [EYE_L[0] - 0.13, EYE_L[1] - 0.2, EYE_L[2] - 0.1]; // micro kẹp ngực trái, ngay dưới vai (hệ xe)

const yawPitchTo = (from: V3, to: V3) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
  return { yaw: (Math.atan2(-dx, -dz) * 180) / Math.PI, pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI };
};
export const driveCamAt = (t: number) => camAt(t);
const camAt = (t: number) => {
  const z = carZ(t), v = speedAt(t);
  const bump = (0.0025 * Math.sin(t * 23) + 0.0018 * Math.sin(t * 37 + 1)) * (v / 13) + 0.004 * Math.sin(t * 2.1);
  const pos: V3 = [EYE_L[0], EYE_L[1] + bump, z + EYE_L[2]];
  // C09: nhìn đường, liếc theo cột mốc
  let yaw = 1 - 8 * Math.sin(Math.PI * smooth(t, 0.35, 1.25));
  let pitch = -7 + bump * 60;
  // C10: thấy van trong đèn pha rồi quay đầu nhìn theo khi lướt qua (giới hạn -100°)
  const vanC = yawPitchTo(pos, [VAN_X - 0.4, 1.2, VAN_Z]);
  const follow = smooth(t, 1.7, 2.6);
  yaw = lerp(yaw, Math.max(-100, vanC.yaw), follow); pitch = lerp(pitch, vanC.pitch - 3, follow);
  // C11: liếc xuống radio trên vai trái
  const rd = smooth(t, DTL.radioA, DTL.radioB) * (1 - smooth(t, DTL.backA, DTL.backB));
  const mic = yawPitchTo(pos, [MIC_L[0], MIC_L[1], z + MIC_L[2]]);
  yaw = lerp(yaw, mic.yaw - 6, rd); pitch = lerp(pitch, mic.pitch + 12, rd);
  // C12: nhìn lại cửa sổ cabin van
  const win = yawPitchTo(pos, VAN_WIN);
  const bk = smooth(t, DTL.backA, DTL.backB);
  yaw = lerp(yaw, win.yaw, bk); pitch = lerp(pitch, win.pitch - 2, bk);
  const lean = smooth(t, DTL.backA, DTL.phoneA + 0.2); // nhoài người sang phải một chút
  pos[0] += 0.06 * lean; pos[1] -= 0.02 * lean;
  const roll = -1.5 * Math.sin(Math.PI * smooth(t, DTL.slowA, DTL.slowB)) + 2 * Math.sin(Math.PI * rd) * (t < DTL.backA ? 1 : 0) - 1.5 * lean + 0.3 * Math.sin(t * 1.4);
  // C13: liếc xuống tay trái đang siết vô lăng, rồi nhìn lại đường khi tăng tốc
  const hand = smooth(t, DTL.squeezeA, DTL.squeezeA + 0.4) * (1 - smooth(t, 11.6, 12.2));
  const road = smooth(t, DTL.squeezeA, DTL.squeezeA + 0.4);
  yaw = lerp(yaw, 2, road); pitch = lerp(pitch, -7 + bump * 60, road);
  yaw = lerp(yaw, 14, hand); pitch = lerp(pitch, -32, hand);
  const unLean = smooth(t, DTL.squeezeA, DTL.squeezeA + 0.45);
  pos[0] -= 0.06 * lean * unLean; pos[1] += 0.02 * lean * unLean;
  // C14: ngước lên gương chiếu hậu (giữa trên kính chắn gió), nghiêng đầu sát lại một chút
  const mir = smooth(t, DTL.mirA, DTL.mirB);
  const mv = yawPitchTo(pos, [MIRROR[0], MIRROR[1] - 0.03, z + MIRROR[2]]);
  yaw = lerp(yaw, mv.yaw * 0.85, mir); pitch = lerp(pitch, mv.pitch - 4, mir);
  pos[0] += 0.05 * mir; pos[1] += 0.015 * mir;
  const jolt = t > DTL.vanOn && t < DTL.vanOn + 0.3 ? 0.8 * Math.sin((t - DTL.vanOn) * 45) * (1 - (t - DTL.vanOn) / 0.3) : 0; // khựng khi đèn bật
  yaw += 0.6 * Math.sin(t * 0.8);
  return { pos, yaw, pitch: pitch + jolt, roll: roll - 2 * mir };
};
const CameraRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.5;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.fog = new THREE.FogExp2(0x080c12, 0.045);
    scene.background = new THREE.Color(0x04070a);
    const { pos, yaw, pitch, roll } = camAt(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.rotation.order = "YXZ";
    cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.02; cam.far = 160;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t]);
  return null;
};

// ---------------------------------------------------------------- vô lăng (hệ xe)
export const WHEEL_C: V3 = [-0.37, 0.9, -0.31];
export const WHEEL_R = 0.18;
const WHEEL_TILT = deg(26); // mặt vô lăng nghiêng ngửa lên 26° so với phương thẳng đứng
export const wheelAxes = () => {
  const n = new THREE.Vector3(0, Math.sin(WHEEL_TILT), Math.cos(WHEEL_TILT)); // pháp tuyến hướng về người lái
  const u = new THREE.Vector3(1, 0, 0);
  const v = n.clone().cross(u).normalize(); // "lên" trong mặt vô lăng
  return { n, u, v };
};
// núm cần số trên trụ lái (hệ Cruiser): gear 0 = P, 1 = D; trả về tâm núm + trục cần (hướng ra núm)
export const shifterKnob = (gear: number) => {
  const { n } = wheelAxes();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...WHEEL_C), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1))
    .multiply(new THREE.Matrix4().makeTranslation(0.06, 0.035, -0.1))
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(deg(10), 0, deg(-25) + deg(14) * (1 - gear))));
  return { p: new THREE.Vector3(0.205, 0, 0).applyMatrix4(m), axis: new THREE.Vector3(1, 0, 0).transformDirection(m) };
};
export const steerAt = (t: number) => deg(3 * Math.sin(t * 0.9) + 2 * Math.sin(t * 2.3)) * (speedAt(t) / 13) + deg(-4) * smooth(t, 1.6, 3.0) * (1 - smooth(t, 3.4, 4.6)); // lái nhẹ, ôm lề khi phanh

// ---------------------------------------------------------------- người lái (Remy, ngồi)
// thân Remy cho góc nhìn thứ nhất (dùng chung cho Lot.tsx): chất liệu đồng phục, cao 1,80 m, xương chính + bản trùng tên
export const buildRemyRig = (src: THREE.Group) => {
  const r = src; stripExtras(r);
  r.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    m.frustumCulled = false;
    if (/eye|hair|lash/i.test(m.name)) { m.visible = false; return; }
    const conv = (old: THREE.Material) => {
      const o2 = old as THREE.MeshPhongMaterial; const n = old.name.toLowerCase();
      let map = shrinkTex(o2.map);
      if (/body/.test(n) && map) map = skinTex(map);
      const mat = new THREE.MeshPhysicalMaterial({ map, normalMap: shrinkTex(o2.normalMap) ?? null, roughness: /body/.test(n) ? 0.5 : 0.8 });
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      if (/body/.test(n)) { mat.sheen = 0.35; mat.sheenColor = new THREE.Color("#c24a35"); mat.sheenRoughness = 0.6; }
      if (/top/.test(n)) { mat.color = new THREE.Color("#8f8a62"); } // áo đồng phục ô liu như C01–C08
      return mat;
    };
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
  });
  r.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(r);
  r.scale.multiplyScalar(1.8 / bb.getSize(new THREE.Vector3()).y);
  r.updateMatrixWorld(true);
  const bones: Record<string, THREE.Bone[]> = {};
  r.traverse((o) => { if ((o as THREE.Bone).isBone) (bones[o.name.replace(/^mixamorig\d*:?/, "")] ??= []).push(o as THREE.Bone); });
  const rest = new Map<THREE.Bone, THREE.Quaternion>();
  Object.values(bones).flat().forEach((b) => rest.set(b, b.quaternion.clone()));
  const rootOf = (b: THREE.Object3D) => { let o: THREE.Object3D = b; while (o.parent && (o.parent as THREE.Bone).isBone) o = o.parent; return o; };
  const mainRoot = rootOf(bones["LeftHand"][0]);
  const primary: Record<string, THREE.Bone> = {};
  for (const [n, list] of Object.entries(bones)) primary[n] = list.find((b) => rootOf(b) === mainRoot) ?? list[0];
  const mkArm = (side: "Left" | "Right"): Arm => {
    const B = (n: string) => primary[side + n];
    const hand = B("Hand");
    const qh = hand.getWorldQuaternion(new THREE.Quaternion());
    const palmLocal = new THREE.Vector3(0, -1, 0).applyQuaternion(qh.invert());
    const F = (f: string) => [1, 2, 3].map((k) => B(`Hand${f}${k}`));
    return { arm: B("Arm"), fore: B("ForeArm"), hand, mid: B("HandMiddle1"), palmLocal, fingers: ["Index", "Middle", "Ring", "Pinky"].map(F), thumb: [1, 2, 3].map((k) => B(`HandThumb${k}`)) };
  };
  const L = mkArm("Left"), R = mkArm("Right");
  const syncDup = () => { for (const [n, list] of Object.entries(bones)) for (const b of list) if (b !== primary[n]) b.quaternion.copy(primary[n].quaternion); };
  r.position.set(0, 0, 0); r.updateMatrixWorld(true);
  const eyeMid = wpos(bones["LeftEye"][0]).add(wpos(bones["RightEye"][0])).multiplyScalar(0.5);
  const g = new THREE.Group(); g.add(r);
  return { r, g, bones, rest, primary, L, R, eyeMid, syncDup };
};
export type RemyRig = ReturnType<typeof buildRemyRig>;

// hai tay nắm vành vô lăng (dùng chung: C09–C14 và cuối C08c trong Lot.tsx). cab = ma trận hệ Cruiser → thế giới; st = góc vô lăng
export const wheelHandsSolve = (rig: RemyRig, cab: THREE.Matrix4, st: number, sq: number, t: number) => {
  const { g, L, R } = rig;
  const rot = new THREE.Matrix4().extractRotation(cab);
  const ax = wheelAxes();
  const n = ax.n.applyMatrix4(rot), u = ax.u.applyMatrix4(rot), v = ax.v.applyMatrix4(rot);
  const C = new THREE.Vector3(...WHEEL_C).applyMatrix4(cab);
  const rimPt = (th: number) => C.clone().add(u.clone().multiplyScalar(WHEEL_R * Math.sin(th + st))).add(v.clone().multiplyScalar(WHEEL_R * Math.cos(th + st)));
  const solveHand = (A: Arm, th: number, side: number, g0: number) => {
    const P = rimPt(th);
    const out = P.clone().sub(C).normalize(); // hướng ra ngoài vành
    const tang = n.clone().cross(out).multiplyScalar(-side).normalize(); // dọc vành
    // ngón tay vòng qua vành từ ngoài vào trong, lòng bàn tay áp vào vành (hướng vào tâm + ra trước)
    const fDir = out.clone().multiplyScalar(-0.55).add(n.clone().multiplyScalar(-0.55)).add(tang.clone().multiplyScalar(0.35)).normalize();
    const palm = out.clone().multiplyScalar(-0.75).add(n.clone().multiplyScalar(-0.45)).normalize();
    const pole = new THREE.Vector3(side * 0.9, -1.2, 0.3).applyMatrix4(rot);
    let tgt = P.clone().add(out.clone().multiplyScalar(0.045)).add(n.clone().multiplyScalar(0.03)).sub(fDir.clone().multiplyScalar(0.06));
    for (let k = 0; k < 3; k++) {
      solveArm(A, tgt, pole, fDir, palm, 0.45);
      g.updateMatrixWorld(true);
      const pc = wpos(A.hand).lerp(wpos(A.mid), 0.75); // giữa lòng bàn tay
      const want = P.clone().add(out.clone().multiplyScalar(0.03)).add(n.clone().multiplyScalar(0.025));
      tgt = tgt.add(want.sub(pc).multiplyScalar(0.8));
    }
    grip(A, g0, 0.45, 1);
  };
  solveHand(L, deg(-62 + 1.2 * sq * Math.sin(t * 31)), -1, 0.95 + 0.28 * sq);
  solveHand(R, deg(62), 1, 0.95);
};
const Driver: React.FC<{ t: number; src: THREE.Group; micRef: { p: THREE.Vector3; q: THREE.Quaternion } }> = ({ t, src, micRef }) => {
  const rig = useMemo(() => buildRemyRig(src), [src]);

  const { r, g, bones, rest, primary, L, R, eyeMid, syncDup } = rig;
  const z = carZ(t);
  const lean = smooth(t, DTL.backA, DTL.phoneA + 0.2);
  // thân ngồi thẳng nhìn phía trước (đầu quay riêng theo camera), mắt trùng camera lúc nhìn thẳng
  g.position.set(EYE_L[0] + 0.05 * lean, EYE_L[1], z + EYE_L[2]);
  g.rotation.set(0, Math.PI, deg(-3) * lean);
  r.position.set(-eyeMid.x, -eyeMid.y, -eyeMid.z - 0.06);
  for (const [b, q] of rest) b.quaternion.copy(q);
  for (const hb of bones["Head"] ?? []) hb.scale.setScalar(0.001);
  for (const nb of bones["Neck"] ?? []) nb.scale.setScalar(0.4);
  g.updateMatrixWorld(true);
  // ngồi: đùi chĩa ra trước, cẳng chân thẳng xuống bàn đạp
  for (const side of ["Left", "Right"]) {
    const up = primary[side + "UpLeg"], leg = primary[side + "Leg"], foot = primary[side + "Foot"];
    if (!up || !leg || !foot) continue;
    const hip = wpos(up);
    const knee = hip.clone().add(new THREE.Vector3(side === "Left" ? -0.04 : 0.06, 0.02, -0.44));
    aim(up, leg, knee);
    aim(leg, foot, knee.clone().add(new THREE.Vector3(0, -0.42, -0.12)));
  }
  g.updateMatrixWorld(true);

  // hai tay trên vô lăng: tay trái ~10 giờ, tay phải ~2 giờ
  const sq = smooth(t, DTL.squeezeA, DTL.squeezeB) * (1 - smooth(t, 13.0, 13.8)); // C13: siết chặt, run rất nhẹ
  wheelHandsSolve(rig, new THREE.Matrix4().makeTranslation(0, 0, z), steerAt(t), sq, t);
  syncDup();
  g.updateMatrixWorld(true);
  // micro radio kẹp trên vai trái (ngực trái, ngay dưới xương đòn)
  const sh = wpos(primary["LeftArm"]), neck = wpos(primary["Neck"] ?? primary["Spine2"]);
  void sh; void neck;
  micRef.p.set(MIC_L[0], MIC_L[1], z + MIC_L[2]);
  micRef.q.setFromEuler(new THREE.Euler(deg(-55), deg(25), 0));
  return <primitive object={g} />;
};

// micro vai (Motorola-style): thân đen, lưới loa, đèn LED xanh khi có tiếng
export const ShoulderMic: React.FC<{ t: number; mref: { p: THREE.Vector3; q: THREE.Quaternion }; on?: boolean }> = ({ t, mref, on: onProp }) => {
  const on = onProp ?? (t >= DTL.squelch && t < DTL.mari11[1] + 0.1);
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.55 }), []);
  const grill = useMemo(() => canvasTex(128, 128, (c) => { c.fillStyle = "#1a1b1d"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#050505"; for (let y = 10; y < 118; y += 9) for (let x = 10; x < 118; x += 9) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } }), []);
  return (
    <group position={[mref.p.x, mref.p.y, mref.p.z]} quaternion={mref.q.clone()}> {/* sao chép: cùng một đối tượng Vector3 thì R3F không cập nhật */}
      <mesh geometry={rbox(0.06, 0.085, 0.028, 0.008)} material={body} />
      <mesh position={[0, -0.006, 0.0145]}><planeGeometry args={[0.046, 0.05]} /><meshStandardMaterial map={grill} roughness={0.7} /></mesh>
      <mesh position={[0.018, 0.033, 0.0145]}><circleGeometry args={[0.0045, 16]} /><meshBasicMaterial color={on ? "#3dff6a" : "#0c2a14"} toneMapped={false} /></mesh>
      <mesh position={[-0.02, 0.05, 0]}><boxGeometry args={[0.012, 0.02, 0.012]} /><meshStandardMaterial color="#0a0a0a" /></mesh>
      {/* dây xoắn chạy xuống dưới */}
      <mesh position={[0, -0.09, -0.01]}><cylinderGeometry args={[0.005, 0.005, 0.1, 8]} /><meshStandardMaterial color="#0b0b0b" roughness={0.5} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- kính chắn gió: giọt mưa đọng, cần gạt quét sạch
const WS_B: V3 = [0, 0.99, -0.86]; // mép dưới (giữa) kính chắn gió, hệ xe
const WS_A = Math.atan2(0.46, 0.41); // kính ngả về phía người lái
const WS_W = 1.5, WS_H = Math.hypot(0.41, 0.46);
const WIPER_PIVOTS = [-0.62, 0.0]; // x của trục gạt (mép dưới)
const WIPER_LEN = 0.58;
const wiperAngle = (t: number, wipes: readonly number[] = DTL.wipes) => {
  let a = 0;
  for (const w of wipes) {
    if (t < w || t > w + 2 * WIPE_UP) continue;
    const k = (t - w) / WIPE_UP;
    a = WIPE_MAX * (k < 1 ? smooth(k, 0, 1) : 1 - smooth(k - 1, 0, 1));
  }
  return a;
};
const N_DROPS = 4200; // sinh đều từ −40 s đến +20 s (đồng hồ chung), mỗi giọt đọng 10–16 s rồi chảy đi (mờ dần 1 s)
const useWindshieldTex = (t: number) => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  }, []);
  const c = (tex.image as HTMLCanvasElement).getContext("2d")!;
  c.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < N_DROPS; i++) {
    const x = (rnd(i) - 0.5) * WS_W, y = rnd(i + 333) * WS_H;
    const born = -40 + rnd(i + 777) * 60, life = 10 + rnd(i + 888) * 6;
    if (born > t || t > born + life) continue;
    // lần quét gần nhất đi qua giọt này (lượt lên) sau khi giọt rơi xuống → bị gạt sạch
    let wiped = false;
    for (const px of WIPER_PIVOTS) {
      const dx = x - px, dy = y, d = Math.hypot(dx, dy), phi = Math.atan2(dy, dx);
      if (d > WIPER_LEN || phi < 0 || phi > WIPE_MAX) continue;
      for (const w of WIPES_ABS) { const tp = w + WIPE_UP * (phi / WIPE_MAX); if (tp > born && tp <= t) wiped = true; }
    }
    if (wiped) continue;
    const a = Math.min(1, born + life - t);
    const cx = (x / WS_W + 0.5) * 1024, cy = (1 - y / WS_H) * 512, r = 1.6 + rnd(i + 50) * 3.4;
    c.fillStyle = `rgba(150,170,190,${0.28 * a})`; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    c.fillStyle = `rgba(255,250,235,${0.55 * a})`; c.beginPath(); c.arc(cx - r * 0.3, cy - r * 0.35, r * 0.28, 0, 7); c.fill();
  }
  tex.needsUpdate = true;
  return tex;
};

// gương chiếu hậu thật (Reflector: vẽ lại cảnh từ camera đối xứng qua mặt gương)
const MirrorGlass: React.FC = () => {
  const m = useMemo(() => new Reflector(new THREE.PlaneGeometry(0.24, 0.06), { textureWidth: 960, textureHeight: 240, color: 0x9a9a9a, clipBias: 0.002 }), []);
  return <primitive object={m} position={[0, 0, 0.0165]} />;
};
// nửa sau cabin (chỉ thấy qua gương): băng ghế sau, kính sau, trụ C
const RearCabin: React.FC<{ fabric: THREE.Material; plastic: THREE.Material; glass: THREE.Material }> = ({ fabric, plastic, glass }) => (
  <group>
    <mesh position={[0, 0.55, 1.0]} material={fabric}><boxGeometry args={[1.45, 0.14, 0.5]} /></mesh>
    <mesh position={[0, 0.88, 1.27]} rotation={[deg(-14), 0, 0]} material={fabric}><boxGeometry args={[1.45, 0.62, 0.12]} /></mesh>
    <mesh position={[0, 1.13, 1.55]} material={plastic}><boxGeometry args={[1.5, 0.03, 0.4]} /></mesh>
    <mesh position={[0, 1.3, 1.5]} rotation={[deg(-58), 0, 0]} material={glass}><planeGeometry args={[1.3, 0.5]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.72, 1.3, 1.45]} rotation={[deg(-58), 0, 0]} material={plastic}><boxGeometry args={[0.16, 0.55, 0.05]} /></mesh>)}
    <mesh position={[0, 1.47, 1.42]} material={plastic}><boxGeometry args={[1.6, 0.03, 0.5]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.8, 1.22, 1.15]} material={plastic}><boxGeometry args={[0.06, 0.5, 0.3]} /></mesh>)}
  </group>
);

// ---------------------------------------------------------------- xe tuần tra (nhìn từ trong)
// ---------------------------------------------------------------- vân bề mặt nội thất
const useInteriorTex = () => useMemo(() => {
  const noise = (sz: number, base: number, amp: number, seed: number) => canvasTex(sz, sz, (c) => { c.fillStyle = `rgb(${base},${base},${base})`; c.fillRect(0, 0, sz, sz); for (let i = 0; i < sz * sz * 0.35; i++) { const v = base + (rnd(i + seed) - 0.5) * amp; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(rnd(i + seed + 1) * sz, rnd(i + seed + 2) * sz, 1.5, 1.5); } });
  const grain = noise(256, 128, 90, 11);
  const cloth = canvasTex(256, 256, (c) => { c.fillStyle = "#808080"; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { const v = 110 + ((x + y) / 4 % 2) * 30 + rnd(x * 13 + y) * 25; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 3, 3); } });
  const carpet = noise(256, 120, 120, 77);
  const vent = canvasTex(128, 64, (c) => { c.fillStyle = "#050505"; c.fillRect(0, 0, 128, 64); c.fillStyle = "#2b2c2f"; for (let y = 4; y < 64; y += 9) c.fillRect(0, y, 128, 4); });
  for (const tx of [grain, cloth, carpet]) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 3); }
  return { grain, cloth, carpet, vent };
}, []);
// ghế có đệm bo, gờ ôm hai bên, tựa lưng ngả, gối đầu trên 2 thanh
const Seat: React.FC<{ x: number; y: number; fabric: THREE.Material; plastic: THREE.Material }> = ({ x, y, fabric, plastic }) => (
  <group position={[x, y, 0.15]}>
    <mesh geometry={rbox(0.5, 0.12, 0.52, 0.05)} material={fabric} />
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.22, 0.04, 0.0]} geometry={rbox(0.08, 0.1, 0.5, 0.04)} material={fabric} />)}
    <group position={[0, 0.06, 0.27]} rotation={[deg(-12), 0, 0]}>
      <mesh position={[0, 0.33, 0]} geometry={rbox(0.5, 0.66, 0.13, 0.05)} material={fabric} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.22, 0.3, -0.04]} geometry={rbox(0.08, 0.56, 0.12, 0.04)} material={fabric} />)}
      {[-0.07, 0.07].map((dx) => <mesh key={dx} position={[dx, 0.72, 0]}><cylinderGeometry args={[0.006, 0.006, 0.1, 8]} /><meshStandardMaterial color="#8a8d92" metalness={1} roughness={0.3} /></mesh>)}
      <mesh position={[0, 0.82, 0.01]} geometry={rbox(0.26, 0.16, 0.1, 0.045)} material={fabric} />
    </group>
    <mesh position={[0, -0.1, 0]} geometry={rbox(0.42, 0.08, 0.46, 0.02)} material={plastic} />
  </group>
);
// lot: xe đỗ trong bãi (Lot.tsx) → chỉ phần nội thất; vỏ, kính hông, cửa, trần do mô hình xe car.fbx lo
export type CabLot = { power: number; wipes: readonly number[]; clock: string; ws?: { b: V3; a: number; k: number }; roofY?: number; mirror?: boolean; tAbs?: number; steer?: number; speed?: number; gear?: number }; // ws/roofY: khớp kính chắn gió + trần của mô hình xe thật
export const Cruiser: React.FC<{ t: number; lot?: CabLot }> = ({ t, lot }) => {
  const z = lot ? 0 : carZ(t);
  const pw = lot ? lot.power : 1;
  const drops = useWindshieldTex(lot ? lot.tAbs ?? t + SEQ_C08B0 : t);
  const sideDrops = useMemo(() => canvasTex(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 110; i++) { const x = rnd(i + 2e3) * 512, y = rnd(i + 3e3) * 512, r = 1.2 + rnd(i + 4e3) * 2.6; c.fillStyle = "rgba(150,170,190,.25)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "rgba(255,250,235,.45)"; c.fillRect(x - r * 0.3, y - r * 0.4, 1.2, 1.2); }
  }), []);
  const clockTex = useMemo(() => canvasTex(256, 96, (c) => { c.fillStyle = "#050403"; c.fillRect(0, 0, 256, 96); c.fillStyle = "#ffb547"; c.font = "bold 64px 'DejaVu Sans Mono'"; c.textAlign = "center"; c.fillText(lot ? lot.clock : "2:17", 128, 72); }), [lot?.clock]); // lot.clock đổi 2:16 → 2:17 khi lăn bánh (C08c)
  const mdtTex = useMemo(() => canvasTex(512, 320, (c) => {
    c.fillStyle = "#06101c"; c.fillRect(0, 0, 512, 320);
    c.strokeStyle = "rgba(90,140,200,.35)"; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, 40 + i * 32 + 10 * Math.sin(i)); c.bezierCurveTo(170, 20 + i * 30, 340, 70 + i * 28, 512, 40 + i * 31); c.stroke(); }
    c.strokeStyle = "rgba(240,200,90,.6)"; c.lineWidth = 6; c.beginPath(); c.moveTo(60, 300); c.bezierCurveTo(200, 200, 260, 160, 470, 30); c.stroke(); // đường hạt 9
    c.fillStyle = "#38d0ff"; c.beginPath(); c.arc(250, 165, 9, 0, 7); c.fill();
    c.fillStyle = "rgba(200,220,240,.8)"; c.font = "bold 22px 'DejaVu Sans'"; c.fillText("CR 9", 300, 150); c.fillText("UNIT 3", 20, 30);
  }), []);
  const IT = useInteriorTex();
  const plastic = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1e1f22", roughness: 0.62, bumpMap: IT.grain, bumpScale: 0.6 }), [IT]);
  const plasticL = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2b2d30", roughness: 0.7, bumpMap: IT.grain, bumpScale: 0.6 }), [IT]);
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ map: IT.cloth, color: "#4a4b50", roughness: 1, bumpMap: IT.cloth, bumpScale: 1.2 }), [IT]);
  const leather = useMemo(() => new THREE.MeshStandardMaterial({ color: "#141415", roughness: 0.55, bumpMap: IT.grain, bumpScale: 1.5 }), [IT]);
  const carpet = useMemo(() => new THREE.MeshStandardMaterial({ map: IT.carpet, color: "#3a3b3e", roughness: 1 }), [IT]);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5d6166", metalness: 0.8, roughness: 0.4 }), []);
  const paint = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0b0c0e", metalness: 0.5, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#0a0d10", roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false }), []);
  const rubber = useMemo(() => new THREE.MeshStandardMaterial({ color: "#090909", roughness: 0.5 }), []);
  const wa = wiperAngle(t, lot ? lot.wipes : DTL.wipes);
  const st = lot ? lot.steer ?? 0 : steerAt(t);
  const spd = lot ? lot.speed ?? 0 : speedAt(t);
  const gearUp = deg(14) * (1 - (lot ? lot.gear ?? 0 : 1)); // cần số: P (cao hơn 14°) → D
  const { n } = wheelAxes();
  const heads = useMemo(() => [0, 1].map(() => { const l = new THREE.SpotLight("#fff1d6", 260, 70, deg(24), 0.45, 1.6); l.target.position.set(0, -1.6, -14); l.add(l.target); return l; }), []);
  return (
    <group position={[0, 0, z]}>
      {!lot && <>
      {/* đèn pha */}
      {[-0.68, 0.68].map((x, i) => <group key={x} position={[x, 0.72, -2.3]}><primitive object={heads[i]} /></group>)}
      {/* ánh đèn pha hắt từ mặt đường ướt sang lề phải */}
      <pointLight position={[1.2, 0.7, -2.2]} color="#ffdcae" intensity={2.2} distance={7} decay={2} />
      {/* nắp capô: nay là vỏ Crown Vic (PoliceShell) */}
      </>}
      {/* táp-lô */}
      <mesh geometry={rbox(1.62, 0.26, 0.5, 0.06)} material={plastic} position={[0, 0.86, -0.72]} />
      {/* mặt trên táp-lô bo tròn (ốp mềm) + đường chia hộc găng tay */}
      <mesh position={[0, 0.975, -0.74]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.55]} material={plasticL}><cylinderGeometry args={[0.07, 0.07, 1.6, 24, 1, false, 0, Math.PI]} /></mesh>
      <mesh position={[0.42, 0.83, -0.468]}><planeGeometry args={[0.42, 0.005]} /><meshBasicMaterial color="#060606" /></mesh>
      <mesh position={[0.42, 0.905, -0.468]}><planeGeometry args={[0.42, 0.005]} /><meshBasicMaterial color="#060606" /></mesh>
      <mesh position={[0.56, 0.87, -0.466]} material={metal}><boxGeometry args={[0.06, 0.012, 0.006]} /></mesh>
      {/* mui che cụm đồng hồ */}
      <mesh position={[-0.37, 1.045, -0.6]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.7]} material={plastic}><cylinderGeometry args={[0.075, 0.075, 0.48, 24, 1, true, 0, Math.PI]} /></mesh>
      {/* cửa gió: 2 giữa, 2 hai bên (lá gió ngang) */}
      {[-0.72, -0.12, 0.12, 0.72].map((x) => (
        <group key={x} position={[x, 0.93, -0.468]}>
          <mesh geometry={rbox(0.13, 0.065, 0.02, 0.008)} material={plasticL} />
          <mesh position={[0, 0, 0.011]}><planeGeometry args={[0.11, 0.05]} /><meshStandardMaterial map={IT.vent} roughness={0.7} /></mesh>
        </group>
      ))}
      {/* cột giữa: núm điều hoà + nút đèn khẩn cấp */}
      {[-0.05, 0.08, 0.21].map((x) => <mesh key={x} position={[x, 0.79, -0.46]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.018, 0.02, 0.02, 20]} /><meshStandardMaterial color="#121314" roughness={0.5} /></mesh>)}
      <mesh position={[0.08, 0.93, -0.462]} rotation={[0, 0, 0]}><circleGeometry args={[0.012, 3]} /><meshBasicMaterial color={pw > 0.5 ? "#e0302a" : "#4a1210"} toneMapped={false} /></mesh>
      {/* cụm đồng hồ trước mặt người lái */}
      <mesh geometry={rbox(0.42, 0.13, 0.16, 0.04)} material={plastic} position={[-0.37, 1.0, -0.6]} />
      {[-0.46, -0.28].map((x) => (
        <group key={x} position={[x, 0.975, -0.515]} rotation={[deg(-25), 0, 0]}>
          <mesh><circleGeometry args={[0.055, 32]} /><meshBasicMaterial color="#04070b" /></mesh>
          <mesh position={[0, 0, 0.001]}><ringGeometry args={[0.048, 0.052, 40]} /><meshBasicMaterial color="#2f6fd6" toneMapped={false} transparent opacity={0.55 * pw} /></mesh>
          <mesh position={[0, 0, 0.002]} rotation={[0, 0, x < -0.4 ? deg(110) - deg(140) * (spd / 13) : deg(40 + 70 * (1 - pw))]}><planeGeometry args={[0.004, 0.045]} /><meshBasicMaterial color="#ff5a2a" toneMapped={false} transparent opacity={0.15 + 0.85 * pw} /></mesh>
        </group>
      ))}
      <pointLight position={[-0.37, 1.0, -0.56]} color="#4d7fd8" intensity={0.03 * pw} distance={0.5} decay={2} />
      {/* bảng giữa: đồng hồ 2:17 + đài */}
      <mesh position={[0.08, 0.93, -0.48]} rotation={[deg(-12), 0, 0]}><planeGeometry args={[0.1, 0.038]} /><meshBasicMaterial map={clockTex} toneMapped={false} color={pw > 0.5 ? "#ffffff" : "#111111"} /></mesh>
      <mesh geometry={rbox(0.24, 0.08, 0.04, 0.01)} material={plasticL} position={[0.08, 0.86, -0.49]} />
      {/* máy tính tuần tra (MDT) trên giá giữa, quay về người lái */}
      <group position={[0.22, 0.98, -0.3]} rotation={[deg(-18), deg(28), 0]}>
        <mesh geometry={rbox(0.3, 0.2, 0.025, 0.01)} material={plastic} />
        <mesh position={[0, 0, 0.0135]}><planeGeometry args={[0.27, 0.17]} /><meshBasicMaterial map={mdtTex} color={pw > 0.5 ? "#7f8a99" : "#0b0d10"} toneMapped={false} /></mesh>
        <pointLight position={[0, 0, 0.2]} color="#5d8fd0" intensity={0.35 * pw} distance={1.5} decay={2} />
        <mesh position={[0, -0.2, -0.02]}><cylinderGeometry args={[0.015, 0.015, 0.25, 8]} /><primitive object={plasticL} attach="material" /></mesh>
      </group>
      {/* vô lăng */}
      <group position={WHEEL_C} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)}>
        <group rotation={[0, 0, -st]}>
          <mesh material={leather}><torusGeometry args={[WHEEL_R, 0.017, 16, 72]} /></mesh>
          {/* đệm túi khí + logo, 3 nan bọc da */}
          <mesh position={[0, -0.01, -0.03]} geometry={rbox(0.15, 0.115, 0.06, 0.035)} material={plastic} />
          <mesh position={[0, -0.01, 0.0005]}><circleGeometry args={[0.014, 20]} /><meshStandardMaterial color="#9a9ea3" metalness={1} roughness={0.3} /></mesh>
          {[deg(0), deg(180), deg(-90)].map((a) => <mesh key={a} rotation={[0, 0, a]} position={[0.11 * Math.cos(a), 0.11 * Math.sin(a) - 0.01, -0.025]} geometry={rbox(0.09, 0.04, 0.02, 0.009)} material={leather} />)}
        </group>
        <mesh position={[0, -0.02, -0.17]} geometry={rbox(0.1, 0.085, 0.26, 0.03)} material={plastic} />
        {/* cần xi-nhan (trái), cần gạt nước (phải), cần số trên trụ lái (phải, kiểu xe tuần tra) */}
        <mesh position={[-0.11, 0.0, -0.09]} rotation={[0, 0, deg(8)]}><cylinderGeometry args={[0.006, 0.008, 0.14, 8]} onUpdate={(g) => g.rotateZ(Math.PI / 2)} /><primitive object={plasticL} attach="material" /></mesh>
        <mesh position={[0.11, 0.0, -0.09]} rotation={[0, 0, deg(-8)]}><cylinderGeometry args={[0.006, 0.008, 0.14, 8]} onUpdate={(g) => g.rotateZ(Math.PI / 2)} /><primitive object={plasticL} attach="material" /></mesh>
        <group position={[0.06, 0.035, -0.1]} rotation={[deg(10), 0, deg(-25) + gearUp]}>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.007, 0.007, 0.2, 8]} /><primitive object={metal} attach="material" /></mesh>
          <mesh position={[0.205, 0, 0]}><sphereGeometry args={[0.016, 12, 10]} /><primitive object={plastic} attach="material" /></mesh>
        </group>
      </group>
      {/* kính chắn gió + giọt mưa + cần gạt */}
      <group position={lot?.ws?.b ?? CV_WS.b} rotation={[lot?.ws?.a ?? CV_WS.a, 0, 0]} scale={[1, lot?.ws?.k ?? CV_WS.k, 1]}>
        <mesh position={[0, WS_H / 2, 0]} material={glass}><planeGeometry args={[WS_W, WS_H]} /></mesh>
        <mesh position={[0, WS_H / 2, 0.002]}><planeGeometry args={[WS_W, WS_H]} /><meshBasicMaterial map={drops} transparent depthWrite={false} toneMapped={false} /></mesh>
        {WIPER_PIVOTS.map((px) => (
          <group key={px} position={[px, 0.02, -0.012]} rotation={[0, 0, wa]}>
            <mesh position={[WIPER_LEN / 2, 0, 0]} material={rubber}><boxGeometry args={[WIPER_LEN, 0.012, 0.012]} /></mesh>
            <mesh position={[WIPER_LEN / 2 + 0.03, 0, -0.006]} material={rubber}><boxGeometry args={[WIPER_LEN * 0.9, 0.02, 0.008]} /></mesh>
          </group>
        ))}
      </group>
      {/* trụ A, trần, khung kính: nay là vỏ Crown Vic */}
      {false && <>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.76, 1.19, -0.63]} rotation={[WS_A, 0, s * deg(-6)]} material={plasticL}><boxGeometry args={[0.07, 0.68, 0.06]} /></mesh>)}
      <mesh position={[0, 1.47, 0.25]} material={fabric}><boxGeometry args={[1.6, 0.03, 1.9]} /></mesh>
      <mesh position={[0, 1.43, -0.42]} material={plasticL}><boxGeometry args={[1.6, 0.06, 0.08]} /></mesh>
      </>}
      {/* gương chiếu hậu */}
      <group position={MIRROR} rotation={[deg(6.5), deg(-26), 0]}> {/* pháp tuyến = phân giác (gương→mắt, gương→kính sau) */}
        {(PART2 || lot?.mirror) && <MirrorGlass />}
        <mesh geometry={rbox(0.26, 0.075, 0.03, 0.012)} material={plastic} />
        {!(PART2 || lot?.mirror) && <mesh position={[0, 0, 0.016]}><planeGeometry args={[0.24, 0.06]} /><meshStandardMaterial color="#1b1f24" metalness={1} roughness={0.08} /></mesh>}
        <mesh position={[0, 0.07, -0.01]}><boxGeometry args={[0.02, 0.08, 0.02]} /><primitive object={plastic} attach="material" /></mesh>
      </group>
      {/* cửa hai bên: tấm ốp + kính cửa sổ có giọt nước */}
      {false && [-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.82, 0.78, 0.15]} material={plasticL}><boxGeometry args={[0.07, 0.5, 1.7]} /></mesh>
          <mesh position={[s * 0.8, 1.05, 0.15]} material={plastic}><boxGeometry args={[0.1, 0.05, 1.7]} /></mesh>
          <mesh position={[s * 0.81, 1.25, 0.12]} rotation={[0, s * Math.PI / 2, 0]} material={glass}><planeGeometry args={[1.55, 0.4]} /></mesh>
          <mesh position={[s * 0.808, 1.25, 0.12]} rotation={[0, -s * Math.PI / 2, 0]}><planeGeometry args={[1.55, 0.4]} /><meshBasicMaterial map={sideDrops} transparent depthWrite={false} toneMapped={false} /></mesh>
          <mesh position={[s * 0.8, 1.27, 1.02]} material={plasticL}><boxGeometry args={[0.07, 0.42, 0.1]} /></mesh>
        </group>
      ))}
      {(PART2 || lot?.mirror) && <RearCabin fabric={fabric} plastic={plasticL} glass={glass} />}
      {/* ghế phụ, bệ giữa, ghế sau */}
      <Seat x={0.4} y={0.55} fabric={fabric} plastic={plastic} />
      <Seat x={-0.37} y={0.48} fabric={fabric} plastic={plastic} />
      {/* bệ giữa: hộp thiết bị cảnh sát (bảng điều khiển còi/đèn có nút sáng, đầu điều khiển radio) */}
      <mesh position={[0.02, 0.6, -0.05]} geometry={rbox(0.22, 0.24, 0.72, 0.03)} material={plastic} />
      <group position={[0.02, 0.735, -0.2]} rotation={[deg(-20), 0, 0]}>
        <mesh geometry={rbox(0.2, 0.03, 0.16, 0.01)} material={plasticL} />
        {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-0.075 + (i % 4) * 0.05, 0.016, -0.035 + Math.floor(i / 4) * 0.05]}><boxGeometry args={[0.035, 0.006, 0.03]} /><meshBasicMaterial color={pw > 0.5 ? ["#c43a2e", "#2e5ac4", "#d9a52a", "#9aa0a8"][i % 4] : "#141414"} toneMapped={false} /></mesh>)}
      </group>
      <group position={[0.02, 0.73, 0.08]} rotation={[deg(-15), 0, 0]}>
        <mesh geometry={rbox(0.18, 0.05, 0.1, 0.012)} material={plasticL} />
        <mesh position={[0, 0.026, -0.01]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.1, 0.03]} /><meshBasicMaterial color={pw > 0.5 ? "#4fd07a" : "#0b120d"} toneMapped={false} /></mesh>
      </group>
      {/* sàn thảm + bàn đạp */}
      <mesh position={[0, 0.4, -0.2]} material={carpet}><boxGeometry args={[1.6, 0.04, 2.6]} /></mesh>
      <mesh position={[-0.42, 0.5, -0.78]} rotation={[deg(-55), 0, 0]} geometry={rbox(0.12, 0.09, 0.02, 0.008)} material={leather} />
      <mesh position={[-0.24, 0.48, -0.8]} rotation={[deg(-60), 0, 0]} geometry={rbox(0.05, 0.16, 0.012, 0.005)} material={metal} />
      {/* tấm vách ngăn sau ghế trước: khung thép + kính polycarbonate (xe tuần tra) */}
      <group position={[0, 0, 0.8]}>
        <mesh position={[0, 0.98, 0]} material={metal}><boxGeometry args={[1.5, 0.03, 0.03]} /></mesh>
        <mesh position={[0, 0.72, 0]} material={plastic}><boxGeometry args={[1.5, 0.5, 0.02]} /></mesh>
        {/* tấm polycarbonate: không nhận đèn (đèn pha xe phía trước loé thành 2 đốm trên tấm này → trong gương như xe bám theo sau) */}
        <mesh position={[0, 1.2, 0]}><planeGeometry args={[1.44, 0.42]} /><meshBasicMaterial color="#9fb0b8" transparent opacity={0.05} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        {[-0.72, 0, 0.72].map((x) => <mesh key={x} position={[x, 1.2, 0]} material={metal}><boxGeometry args={[0.03, 0.46, 0.03]} /></mesh>)}
      </group>
      {/* tấm che nắng gập trên kính */}
      {[-0.37, 0.4].map((x) => <mesh key={x} position={[x, (lot?.roofY ?? 1.33) - 0.04, -0.36]} rotation={[deg(-8), 0, 0]} geometry={rbox(0.4, 0.02, 0.17, 0.01)} material={fabric} />)}
    </group>
  );
};

// ---------------------------------------------------------------- đường, rừng, cột mốc
// zMax: đường bắt đầu ở z này (C08c: ngay sau góc đồn, phía sau là đường nhựa ra bãi đỗ); vergeMax: [lề trái, lề phải]
export const Road: React.FC<{ zMax?: number; vergeMax?: [number, number]; gapR?: [number, number] }> = ({ zMax = 40, vergeMax = [40, 40], gapR }) => {
  const mud = useMud();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X, 0, (zMax - 200) / 2]}>
        <planeGeometry args={[ROAD_W, zMax + 200]} />
        <meshPhysicalMaterial map={mud.col} roughnessMap={mud.rough} roughness={1} clearcoat={0.55} clearcoatRoughness={0.12} />
      </mesh>
      {[-1, 1].flatMap((s) => {
        // lề: từ −200 tới vergeMax; lề phải chừa khoảng gapR (chỗ đường rừng C14b rẽ vào)
        const zTop = vergeMax[(s + 1) / 2];
        const segs: [number, number][] = s > 0 && gapR ? [[-200, gapR[0]], [gapR[1], zTop]] : [[-200, zTop]];
        return segs.filter(([a, b]) => b > a).map(([a, b]) => (
          <mesh key={`${s}${a}`} rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X + s * (ROAD_W / 2 + 6), 0.01, (a + b) / 2]}>
            <planeGeometry args={[12, b - a]} />
            <meshStandardMaterial color="#121a10" roughness={0.8} />
          </mesh>
        ));
      })}
    </group>
  );
};
export const PineForest: React.FC<{ zMax?: [number, number]; cull?: (x: number, z: number) => boolean; many?: boolean }> = ({ zMax = [99, 99], cull, many = PART2 }) => {
  const bark = useBark();
  const trees = useMemo(() => {
    const out: { x: number; z: number; h: number; r: number }[] = [];
    for (let i = 0; i < (many ? 700 : 420); i++) {
      const side = i % 2 ? 1 : -1;
      const z = i < 420 ? 25 - rnd(i + 500) * 120 : -95 - rnd(i + 500) * 90;
      if (z > zMax[(side + 1) / 2]) continue; // C08c: bỏ cây chồng lên đồn / bãi đỗ
      const x = ROAD_X + side * (5.2 + rnd(i) * 26);
      if (cull?.(x, z)) continue; // C14b: chừa lối đường rừng
      out.push({ x, z, h: 14 + rnd(i + 900) * 16, r: 0.18 + rnd(i + 77) * 0.22 });
    }
    return out;
  }, [zMax[0], zMax[1], cull, many]);
  const needle = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0c1a11", roughness: 0.85 }), []);
  const trunk = useMemo(() => new THREE.MeshStandardMaterial({ map: bark, roughness: 0.9 }), [bark]);
  return (
    <group>
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]}>
          <mesh material={trunk} position={[0, tr.h * 0.5, 0]}><cylinderGeometry args={[tr.r * 0.6, tr.r, tr.h, 8]} /></mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} material={needle} position={[0, tr.h * (0.3 + k * 0.14), 0]} rotation={[0, rnd(i * 7 + k) * 6, 0]}>
              <coneGeometry args={[(1.9 - k * 0.32) * (0.8 + rnd(i + k) * 0.4), tr.h * 0.26, 9]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
// cột mốc dặm kiểu Mỹ: biển xanh phản quang, chữ trắng "MILE / 12" xếp dọc, cọc kim loại
export const MilePost: React.FC = () => {
  const tex = useMemo(() => canvasTex(128, 320, (c) => {
    c.fillStyle = "#0f6b3a"; c.fillRect(0, 0, 128, 320);
    c.strokeStyle = "#f2f2ee"; c.lineWidth = 5; c.strokeRect(7, 7, 114, 306);
    c.fillStyle = "#f2f2ee"; c.textAlign = "center"; c.font = "bold 30px 'DejaVu Sans'"; c.fillText("MILE", 64, 60);
    c.font = "bold 92px 'DejaVu Sans'"; c.fillText("1", 64, 170); c.fillText("2", 64, 280);
  }), []);
  return (
    <group position={MILEPOST} rotation={[0, deg(12), 0]}>
      <mesh position={[0, 0.7, 0]}><boxGeometry args={[0.05, 1.4, 0.03]} /><meshStandardMaterial color="#5d6166" metalness={0.8} roughness={0.4} /></mesh>
      <mesh position={[0, 1.25, 0.02]}><planeGeometry args={[0.2, 0.5]} /><meshStandardMaterial map={tex} roughness={0.35} metalness={0.2} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.18} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- chiếc van (tắt đèn, đỗ lề phải, đầu xe cùng chiều)
export const Van: React.FC<{ t: number }> = ({ t }) => {
  const paint = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#262930", metalness: 0.35, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.2 }), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#05070a", roughness: 0.05, metalness: 0.3, clearcoat: 1, transparent: true, opacity: 0.4, depthWrite: false }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#070707", roughness: 0.8 }), []);
  const tire = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0c0c0d", roughness: 0.7 }), []);
  const lamp = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a0b0b", roughness: 0.3 }), []);
  const lampW = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2a26", roughness: 0.2, metalness: 0.6 }), []);
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6b4a3a", roughness: 0.6 }), []);
  const halo = useGlow();
  // điện thoại: sáng lên (0,12 s), giữ, rồi tắt phụt
  const glow = smooth(t, DTL.phoneA, DTL.phoneA + 0.12) * (1 - smooth(t, DTL.phoneB - 0.06, DTL.phoneB));
  // C14: đèn pha van bật (0,08 s), đứng yên, tắt phụt (0,05 s)
  const hl = smooth(t, DTL.vanOn, DTL.vanOn + 0.08) * (1 - smooth(t, DTL.vanOff, DTL.vanOff + 0.05));
  const vanHeads = useMemo(() => [0, 1].map(() => { const l = new THREE.SpotLight("#fff1d6", 0, 80, deg(26), 0.5, 1.6); l.target.position.set(0, -1.2, -16); l.add(l.target); return l; }), []);
  vanHeads.forEach((l) => { l.intensity = 320 * hl; });
  return (
    <group position={[VAN_X, 0, VAN_Z]} rotation={[0, VAN_YAW, deg(1.5)]}>
      {/* thân thùng */}
      <mesh geometry={rbox(2.0, 1.72, 3.4, 0.12)} material={paint} position={[0, 1.2, 1.0]} />
      {/* đầu xe: capô thấp + kính chắn gió nghiêng */}
      <mesh geometry={rbox(1.96, 0.78, 1.3, 0.12)} material={paint} position={[0, 0.76, -1.95]} />
      {/* cabin rỗng: tấm cửa dưới, khung cửa sổ, mái, trụ A */}
      {[-1, 1].map((s) => <group key={s}>
        <mesh position={[s * 0.97, 0.82, -1.17]} material={paint}><boxGeometry args={[0.05, 0.8, 0.95]} /></mesh>
        <mesh position={[s * 0.97, 1.86, -1.17]} material={paint}><boxGeometry args={[0.05, 0.2, 0.95]} /></mesh>
        <mesh position={[s * 0.95, 1.5, -1.66]} rotation={[deg(-28), 0, 0]} material={paint}><boxGeometry args={[0.08, 0.85, 0.07]} /></mesh>
      </group>)}
      <mesh geometry={rbox(1.98, 0.1, 1.0, 0.04)} material={paint} position={[0, 1.95, -1.18]} />
      <mesh position={[0, 1.08, -1.52]} material={dark}><boxGeometry args={[1.85, 0.2, 0.25]} /></mesh>
      <mesh position={[-0.45, 1.35, -0.9]} material={dark}><boxGeometry args={[0.5, 0.6, 0.12]} /></mesh>
      <mesh position={[0, 1.55, -1.62]} rotation={[deg(-28), 0, 0]} material={glass}><planeGeometry args={[1.7, 0.75]} /></mesh>
      {/* cabin bên trong tối: vách sau ghế, ghế lái */}
      <mesh position={[0, 1.2, -0.72]} material={dark}><boxGeometry args={[1.9, 1.4, 0.04]} /></mesh>
      <mesh position={[-0.45, 0.95, -1.05]} material={dark}><boxGeometry args={[0.5, 0.5, 0.5]} /></mesh>
      {/* cửa sổ hai bên cabin (bên trái xe = phía mặt đường, đối diện TÔI) */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.975, 1.49, -1.17]} rotation={[0, s * Math.PI / 2, 0]} material={glass}><planeGeometry args={[0.95, 0.56]} /></mesh>)}
      {/* khe cửa trượt, tay nắm */}
      <mesh position={[-1.005, 1.1, 0.3]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.012, 1.3]} /><meshBasicMaterial color="#020202" /></mesh>
      <mesh position={[-1.02, 1.15, -0.4]}><boxGeometry args={[0.03, 0.03, 0.16]} /><primitive object={lampW} attach="material" /></mesh>
      {/* đèn: pha (tắt), hậu (tắt) */}
      {[-0.72, 0.72].map((x, i) => <group key={x} position={[x, 0.95, -2.605]}>
        <mesh><boxGeometry args={[0.32, 0.14, 0.02]} />{hl > 0.01 ? <meshBasicMaterial color="#fff6e6" toneMapped={false} /> : <primitive object={lampW} attach="material" />}</mesh>
        {PART2 && <primitive object={vanHeads[i]} />}
        {hl > 0.01 && <sprite position={[0, 0, -0.06]} scale={[2.2, 2.2, 1]}><spriteMaterial map={halo} color="#ffe9c8" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={hl} /></sprite>}
      </group>)}
      {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, 1.1, 2.71]}><boxGeometry args={[0.14, 0.42, 0.02]} /><primitive object={lamp} attach="material" /></mesh>)}
      <mesh position={[0, 1.2, 2.705]}><planeGeometry args={[0.01, 1.4]} /><meshBasicMaterial color="#020202" /></mesh>
      <mesh position={[0, 0.42, 2.72]} material={dark}><boxGeometry args={[1.95, 0.14, 0.08]} /></mesh>
      {/* bánh */}
      {([[-0.92, -1.75], [0.92, -1.75], [-0.92, 1.85], [0.92, 1.85]] as [number, number][]).map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.36, z]} rotation={[0, 0, Math.PI / 2]} material={tire}><cylinderGeometry args={[0.36, 0.36, 0.26, 24]} /></mesh>
      ))}
      {/* C12: màn hình điện thoại trên tay người ngồi ghế lái, soi mờ bàn tay */}
      {glow > 0.001 && (
        <group position={[-0.5, 1.33, -1.32]} rotation={[deg(-40), deg(-70), 0]}>
          <mesh><planeGeometry args={[0.075, 0.15]} /><meshBasicMaterial color="#dbe9ff" toneMapped={false} transparent opacity={0.85 * glow} /></mesh>
          <sprite position={[0, 0, 0.02]} scale={[0.5, 0.5, 1]}><spriteMaterial map={halo} color="#9fc2ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.6 * glow} /></sprite>
          <pointLight position={[0, 0.02, 0.12]} color="#a9c8ff" intensity={6 * glow} distance={2.5} decay={2} />
          {/* ngón tay ôm cạnh điện thoại */}
          <mesh position={[-0.045, -0.02, -0.01]} material={skin} scale={[0.018, 0.075, 0.02]}><sphereGeometry args={[1, 12, 10]} /></mesh>
          <mesh position={[0.01, -0.08, -0.015]} material={skin} scale={[0.05, 0.035, 0.025]}><sphereGeometry args={[1, 12, 10]} /></mesh>
          <mesh position={[0.042, 0.0, -0.01]} material={skin} scale={[0.012, 0.03, 0.012]}><sphereGeometry args={[1, 10, 8]} /></mesh>
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- mưa ngoài xe + mưa sáng trong luồng đèn pha
const N_RAIN = 3000;
// cz/v/op: ghi đè vị trí xe, tốc độ, độ đậm (C08c dùng trong hệ xe đứng yên của Lot.tsx)
export const Rain: React.FC<{ t: number; cz?: number; v?: number; op?: number }> = ({ t, cz: czO, v: vO, op = 1 }) => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_RAIN * 6), 3)); return g; }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cz = czO ?? carZ(t), v = vO ?? speedAt(t);
  for (let i = 0; i < N_RAIN; i++) {
    const x = -10 + rnd(i) * 20, zr = rnd(i + 1e4) * 30;
    const z = cz - 24 + zr;
    const H = 9, speed = 9 + rnd(i + 2e4) * 3;
    const y = H - ((rnd(i + 3e4) * H + t * speed) % H);
    const inside = Math.abs(x) < 0.95 && z > cz - 2.4 && z < cz + 2.4 && y < 1.6;
    if (inside) { pos.setXYZ(i * 2, 0, -50, 0); pos.setXYZ(i * 2 + 1, 0, -50, 0); continue; }
    pos.setXYZ(i * 2, x, y, z);
    pos.setXYZ(i * 2 + 1, x - 0.04, y - 0.3, z + 0.02 + v * 0.012);
  }
  pos.needsUpdate = true;
  return <lineSegments geometry={geo}><lineBasicMaterial color="#6f7f92" transparent opacity={0.07 * op} depthWrite={false} /></lineSegments>;
};
export const BeamRain: React.FC<{ t: number; cz?: number; v?: number; op?: number }> = ({ t, cz: czO, v: vO, op = 1 }) => {
  const N = 900;
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3)); return g; }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cz = czO ?? carZ(t), v = vO ?? speedAt(t);
  for (let i = 0; i < N; i++) {
    const d = 0.4 + rnd(i + 5e4) * 14;
    const spread = 0.2 + d * 0.32;
    const x = (rnd(i + 6e4) - 0.5) * 2 * spread;
    const H = 2.8, ly = H - ((rnd(i + 7e4) * H + t * 9.5) % H);
    const wz = cz - 2.3 - d;
    pos.setXYZ(i * 2, x, ly, wz);
    pos.setXYZ(i * 2 + 1, x - 0.03, ly - 0.24, wz + 0.02 + v * 0.01);
  }
  pos.needsUpdate = true;
  return <lineSegments geometry={geo}><lineBasicMaterial color="#fff1d8" transparent opacity={0.17 * op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></lineSegments>;
};
export const Beams: React.FC<{ t: number; cz?: number; op?: number }> = ({ t, cz, op = 1 }) => {
  const glow = useGlow();
  return (
    <group position={[0, 0, cz ?? carZ(t)]}>
      {[-0.68, 0.68].map((x) => (
        <mesh key={x} position={[x, 0.55, -2.3 - 7]} rotation={[-Math.PI / 2 - deg(3), 0, 0]}>
          <coneGeometry args={[4.0, 14, 40, 1, true]} />
          <meshBasicMaterial color="#ffe2b8" transparent opacity={0.035 * op} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      {/* quầng sáng mờ hắt lên mặt đường ướt phía trước */}
      <sprite position={[0, 0.3, -9]} scale={[9, 3, 1]}><spriteMaterial map={glow} color="#6b5a44" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.25 * op} /></sprite>
    </group>
  );
};

// ---------------------------------------------------------------- cảnh
export const Mile14DriveRaw: React.FC<{ at?: number; debug?: boolean; part2?: boolean }> = ({ at, debug, part2 }) => {
  PART2 = !!part2;
  const frame = useCurrentFrame();
  const t = at ?? frame / DRIVE_FPS + (part2 ? DRIVE2_START_S : 0);
  const remy = useRemy();
  const cv = useRemy("mile14/car_police.fbx");
  const micRef = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  const sa = useSceneAssets(true);
  const cvWorld = new THREE.Matrix4().makeTranslation(0, 0, carZ(t) + CV_Z).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  return (
    <AbsoluteFill style={{ background: "#04070a" }}>
      {remy && cv && sa && <ThreeCanvas width={1920} height={1080} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.02, far: 160 }}>
        <CameraRig t={t} />
        {debug && <ambientLight intensity={6} />}
        <hemisphereLight args={["#2a3a58", "#0d0b09", 0.9]} />
        <directionalLight position={[-20, 30, 10]} color="#6f86ad" intensity={0.7} />
        <directionalLight position={[-8, 6, -4]} color="#5c6f92" intensity={0.6} /> {/* ánh trời đêm hắt từ phía mặt đường → viền sáng mờ trên thân van */}
        <Road gapR={ROAD_GAP_R} />
        <PineForest cull={cullForRoad} />
        <MilePost />
        <ForestRoadWorld tS={t - ARR_T0 - ARR_END} assets={sa} />
        <Van t={t} />
        <Cruiser t={t} />
        <PoliceShell src={cv} world={cvWorld} lamps={1} />
        {/* chìa vẫn cắm trong ổ (vặn ở C08b, nhả về ON) */}
        <group position={[0, 0, carZ(t)]}><Ignition t={t + 100} keyIn={-1e3} crankA={-1e3} fobPress={-1e3} angle={deg(50)} /></group>
        <Beams t={t} />
        <Rain t={t} />
        <BeamRain t={t} />
        <Driver t={t} src={remy} micRef={micRef} />
        <ShoulderMic t={t} mref={micRef} />
      </ThreeCanvas>}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.5) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
