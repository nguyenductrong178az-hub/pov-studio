// Đoạn thử POV đi bộ (chủ kênh 01.12.2026): camera ngang mắt 1,68 m, FOV ngang 85° (không fisheye), lắc đầu theo bước,
// cúi nhìn thấy chân, bước gót-chạm-trước, tay buông đung đưa, tay phải chỉ giơ đèn pin khi cần rồi hạ xuống.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useEffect, useLayoutEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { Cell, loadTex, smooth, type Assets } from "./Cell";
import { Look, Pose, ToonHand, ToonMan } from "./Toon";
import { Defs, NS } from "../../stile2/Neu";

type V3 = [number, number, number];
const deg = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const VF = 75; // FOV dọc 75° (≈107° ngang): đủ thấy mũi giày khi cúi 35–45°
const F = 540 / Math.tan(deg(VF / 2));
const EYE = 1.68, LEG = 0.8;
export const POV_DUR = 10.4;

// ----- mô phỏng: nhịp bước, biên độ, vị trí, hướng thân
const cadAt = (t: number) => {
  const sneak = Math.min(smooth(t, 1.0, 1.4), 1 - smooth(t, 4.4, 4.75));
  const flee = Math.min(smooth(t, 8.8, 9.15), 1 - smooth(t, 9.85, 10.2));
  return sneak * 1.0 + flee * 2.1;
};
const ampAt = (t: number) => lerp(0.3, 0.55, smooth(t, 8.3, 8.9));
const headingAt = (t: number) => (t < 4.8 ? 90 : t < 8.0 ? lerp(90, 20, smooth(t, 4.9, 6.0)) : lerp(20, -90, smooth(t, 8.1, 8.8)));
const sim = (t: number) => {
  let x = 2.4, z = 2.3, ph = 0; const dt = 1 / 60;
  for (let s = 0; s < t; s += dt) {
    const c = cadAt(s), a = ampAt(s), h = deg(headingAt(s));
    const stride = 2 * LEG * Math.sin(a);
    ph += c * dt; x += -Math.sin(h) * stride * c * dt; z += -Math.cos(h) * stride * c * dt;
  }
  return { x, z, ph, cad: cadAt(t), amp: ampAt(t), hd: headingAt(t) };
};

const ME: Look = { skin: "#e0a883", hair: "#2a1f1a", hairStyle: "bald", shirt: "#5a6e52", pants: "#4a5c78", shoe: "#2a2420", iris: "#4a3a2a", eye: 1, brow: 1 };

const Rig: React.FC<{ pos: V3; yaw: number; pitch: number; roll: number }> = ({ pos, yaw, pitch, roll }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.2; gl.outputColorSpace = THREE.SRGBColorSpace;
    scene.fog = new THREE.FogExp2(0x0b0e0d, 0.03); scene.background = new THREE.Color(0x050605);
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(...pos); c.rotation.order = "YXZ"; c.rotation.set(deg(pitch), deg(yaw), deg(roll));
    c.fov = VF; c.near = 0.03; c.far = 160; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  }, [camera, gl, scene, pos, yaw, pitch, roll]);
  return null;
};

const World: React.FC<{ t: number; conc: Assets["conc"] }> = ({ t, conc }) => {
  const S = sim(t);
  const sw = Math.sin(Math.PI * S.ph);          // +1 = chân trái ở trước (gót chạm)
  const cw = Math.cos(Math.PI * S.ph);
  const moving = Math.min(1, S.cad);
  const A = S.amp * Math.min(1, S.cad * 1.6 + 0.0);
  const hdBody = S.hd;
  // ---- chân: gót chạm trước, bàn áp phẳng, nhấc gót đẩy; gối gập khi chân đu về trước
  const thL = -A * sw, thR = A * sw;
  const kneeL = (0.35 + 0.9 * A) * Math.max(0, cw) * (A > 0.01 ? 1 : 0), kneeR = (0.35 + 0.9 * A) * Math.max(0, -cw) * (A > 0.01 ? 1 : 0);
  const ankL = -0.38 * Math.max(0, sw) + 0.5 * Math.max(0, -sw) * (A > 0.01 ? 1 : 0), ankR = -0.38 * Math.max(0, -sw) + 0.5 * Math.max(0, sw) * (A > 0.01 ? 1 : 0);
  const hipY = 0.04 + LEG * Math.cos(A * Math.abs(sw));
  const bob = 0.45 * (hipY - (0.04 + LEG * Math.cos(A * 0.64))) * moving;
  // ---- đầu: dẫn trước thân 0,3 s; liếc, cúi nhìn
  const lead = headingAt(t + 0.3);
  const glance = 12 * Math.sin(smooth(t, 2.4, 3.1) * Math.PI) - 10 * Math.sin(smooth(t, 3.3, 3.9) * Math.PI) + 3 * Math.sin(t * 0.8);
  const pitch0 = -26 * Math.sin(Math.PI * smooth(t, 1.9, 3.1)) * 0.0 + (-55 * (smooth(t, 1.8, 2.5) - smooth(t, 3.3, 3.9)))
    + (-40 * smooth(t, 5.7, 6.4)) + (52 * smooth(t, 7.8, 8.2)) - 12 * smooth(t, 8.2, 8.6) * 0 - (10 * smooth(t, 8.3, 8.9)) * 0;
  const pitchF = t > 8.3 ? lerp(pitch0, 0, smooth(t, 8.2, 8.9)) : pitch0;
  const yaw = lead + glance, pitch = pitchF + (moving > 0.02 ? 0.9 * A / 0.3 * Math.sin(2 * Math.PI * S.ph) : 0) + Math.sin(t * 1.3) * 0.4;
  const roll = (moving > 0.02 ? 1.6 * (A / 0.3) * 0.7 * sw : 0) + Math.sin(t * 0.9) * 0.25;
  const sway = (moving > 0.02 ? 0.02 * (A / 0.3) * sw : 0);
  const hr = deg(yaw);
  const right: V3 = [Math.cos(hr), 0, -Math.sin(hr)];
  const pos: V3 = [S.x + right[0] * sway, EYE - (LEG + 0.04 - hipY) * 0 + bob + Math.sin(t * 1.6) * 0.004, S.z + right[2] * sway];
  // ---- thân (chỉ phần chân) theo hướng bước
  const hb = deg(hdBody), fwdB: V3 = [-Math.sin(hb), 0, -Math.cos(hb)], rtB: V3 = [Math.cos(hb), 0, -Math.sin(hb)];
  const hip: V3 = [S.x - fwdB[0] * 0.05, hipY, S.z - fwdB[2] * 0.05];
  const pose: Partial<Pose> = { lL: [thL, 0.05, kneeL, ankL], lR: [thR, -0.05, kneeR, ankR] };
  // ---- tay: mặc định buông, đung đưa đối bên chân; tay phải giơ đèn pin 6,3–9,0
  const camQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(pitch), hr, deg(roll), "YXZ"));
  const camMat = new THREE.Matrix4().compose(new THREE.Vector3(...pos), camQ, new THREE.Vector3(1, 1, 1));
  const bodyQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, hb, 0, "YXZ"));
  const hang = (side: 1 | -1, swing: number) => {
    const p = new THREE.Vector3(S.x + rtB[0] * 0.24 * side - fwdB[0] * 0.05 + fwdB[0] * swing, 0.74, S.z + rtB[2] * 0.24 * side - fwdB[2] * 0.05 + fwdB[2] * swing);
    const q = bodyQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(swing * 0.9, 0, Math.PI, "XYZ")));
    return { p, q };
  };
  const swA = 0.2 * (A / 0.3) * sw * (moving > 0.02 ? 1 : 0);
  const hl = hang(-1, -swA);   // tay trái (−x thân… dùng side −1)
  const hrR = hang(1, swA);
  const up = smooth(t, 6.3, 7.1) * (1 - smooth(t, 8.4, 9.1));
  const raised = (() => {
    const v = new THREE.Vector3(((1330 - 960) * 0.46) / F, -((800 - 540) * 0.46) / F, -0.46).applyMatrix4(camMat);
    const q = camQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -deg(-30), "ZXY")));
    return { p: v, q };
  })();
  const rp = hrR.p.clone().lerp(raised.p, up), rq = hrR.q.clone().slerp(raised.q, up);
  
  // chùm sáng đèn pin (ánh sáng được phép trong suốt): hình nón cộng sáng + vệt sáng ở điểm chiếu
  const beamOn = up > 0.55 && t > 7.2;
  const tgt = new THREE.Vector3(...(t < 7.9 ? [0.35, -0.02, 1.0] : [0.1, 3.0, 0.8]) as V3);
  const lens = new THREE.Vector3(0.16, 0.07, -0.085).applyQuaternion(rq).add(rp);
  const dirB = tgt.clone().sub(lens), distB = dirB.length(); dirB.normalize();
  const beamQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dirB);
  const flick = 0.85 + 0.15 * Math.sin(t * 37);
  return <>
    <Rig pos={pos} yaw={yaw} pitch={pitch} roll={roll} />
    <hemisphereLight args={["#9fb0b0", "#2a2f30", 0.6]} />
    <Cell t={t} conc={conc} toon />
    <ToonMan look={ME} pose={pose} hip={hip} ry={hb + Math.PI} sc={1} body />
    <ToonHand pos={hl.p} q={hl.q} curl={0.45} side={-1} sleeve={0.18} />
    <ToonHand pos={rp} q={rq} curl={up > 0.5 ? 0.9 : 0.45} side={1} hold={up > 0.05} sleeve={up > 0.3 ? 0.6 : 0.18} />
    {beamOn && <>
      <mesh position={lens.clone().addScaledVector(dirB, distB / 2)} quaternion={beamQ}><coneGeometry args={[0.5 + distB * 0.12, distB, 28, 1, true]} /><meshBasicMaterial color="#fff2c8" transparent opacity={0.09 * flick} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh>
      <mesh position={tgt} scale={[0.6, 0.02, 0.6]}><sphereGeometry args={[1, 20, 10]} /><meshBasicMaterial color="#fff2c8" transparent opacity={0.3 * flick} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </>}
    
  </>;
};
const camOf = (t: number) => {
  const S = sim(t);
  void S;
  return null;
};
void camOf;

export const PovWalkTest: React.FC<{ at?: number; probe?: number[] }> = ({ at, probe }) => {
  const [conc, setConc] = useState<Assets["conc"] | null>(null);
  const [h] = useState(() => delayRender("conc", { timeoutInMilliseconds: 120000 }));
  useEffect(() => { Promise.all([loadTex("column/conc-wall.jpg", true), loadTex("column/conc-normal.jpg"), loadTex("column/conc-roughness.jpg")]).then(([map, normal, rough]) => { setConc({ map, normal, rough }); continueRender(h); }); }, [h]);
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = probe ? probe[Math.floor(frame / 4)] ?? 0 : at ?? frame / 30;
  return (
    <AbsoluteFill style={{ background: "#10151a" }}>
      {conc && <ThreeCanvas width={width} height={height} gl={{ antialias: true }} camera={{ fov: VF, near: 0.03, far: 120 }}><World t={t} conc={conc} /></ThreeCanvas>}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Defs s={NS.gouache} />
        <rect width={1920} height={1080} fill="#05070a" opacity={0.3} />
        <rect width={1920} height={1080} fill="url(#vig)" opacity={0.6} />
      </svg>
    </AbsoluteFill>
  );
};
