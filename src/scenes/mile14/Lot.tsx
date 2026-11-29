// Mile 14 · Tập 1 · C08b (clip riêng, ~11,5 s, đặt giữa C01–C08 và C09–C12): ra cửa sau đồn, đi qua bãi đỗ ướt,
// mở cửa xe tuần tra, ngồi vào, đóng cửa, vặn chìa khoá nổ máy. 2:16 AM, mưa. Không có thoại.
// Toạ độ thế giới = toạ độ phòng của Office.tsx (C08 kết thúc ở (0.1, 1.6, 0.28), yaw 118°, chìa khoá trong tay phải).
// Tường trái phòng ở x = -1.2, cửa thép mở RA NGOÀI (-x). Bãi đỗ thấp hơn sàn 0,3 m (bậc thềm 2 bậc).
// Xe: car.fbx (sơn lại đen trắng kiểu xe sheriff), mũi xe hướng +z, cửa lái (+x của xe) quay về phía toà nhà.
// Cửa lái không phải lưới riêng trong file → tách bằng mặt phẳng cắt: thân xe bỏ phần trong hộp cửa, bản sao chỉ giữ phần trong hộp và xoay quanh bản lề.
// Nội thất: Cruiser của Drive.tsx (cùng táp-lô, vô lăng, MDT với C09–C14), quay 180° vào trong vỏ xe.
// Sơ đồ: locations/mile14-bai-do/plan.json
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { RAW_HFOV, canvasTex, stripExtras, useGlow, walkCamAt, useSceneAssets, TRUCK, sceneCamAt, setSceneMode, ColePerson, TALK_DURATION_S, CABIN_DURATION_S, carW, setColeAt, passDoorM, setTruckDoor, setColePhone, setTruckFlash, TARP_C, setTarpPhone, setColeMix, type ColeMix } from "./Scene";
import { Arm, grip, solveArm, useRemy, wpos, aim, Room, EXIT_DOOR, OFFICE_DURATION_S } from "./Office";
import { DOOR, HANDLE_L, INNER_L, CarState, doorPlanesLocal, prepPolice, buildCarCopy, useDecalTex, DoorHardware } from "./PoliceCar";
import { Ignition, KeyBunch, ignFrame } from "./Keys";
import { wheelHandsSolve, CabLot, Cruiser, EYE_L, WHEEL_C, WHEEL_R, wheelAxes, buildRemyRig, RemyRig, ShoulderMic, shifterKnob, driveCamAt, Road, PineForest, MilePost, Van, Rain, BeamRain, Beams,
  arrPose, arrPoseM, arrSpeed, arrKappa, ARR_T0, ARR_END, ForestRoadWorld, ROAD_GAP_R, cullForRoad, W_SCENE, steerAt, carZ } from "./Drive";

type V3 = [number, number, number];
export const LOT_FPS = 30;
export const LOT_DURATION_S = 18.65;
const deg = (d: number) => (d * Math.PI) / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number, a: number, b: number) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const VFOV = (2 * Math.atan(Math.tan(deg(RAW_HFOV / 2)) * (9 / 16)) * 180) / Math.PI;
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, r);
// ---------------------------------------------------------------- thời gian (s) — scripts/mile14_c08b_assets.py đọc khối này bằng regex
// bộ đàm cầm tay (có thể ghi đè khi thử: prop micv)
let MIC_OFF_P = [0.065, 0.045, 0.045];
let MIC_G_P = 0.9;
let MIC_TH_P = 0.3;

export const LTL = {
  squelch: 1.47,                 // bộ đàm vai: tiếng xè, đèn xanh
  mari: [1.6, 5.57],             // C08c MARI (radio): "Unit three. Cole is not answering his radio."
  me: [13.25, 16.18],            // C08d TÔI (bấm micro vai): "Copy. I'm rolling. Keep trying him."
  pttA: 12.85, pttB: 13.2,       // tay trái lên micro vai
  pttOff: 16.25,
  barA: 0.55, barB: 1.02,        // tay trái vươn tới thanh đẩy
  latch: 1.08,                   // chốt thanh đẩy bật "cạch"
  crackA: 1.1, crackB: 1.42,     // cửa hé 16°, dừng một nhịp (vệt sáng natri + tiếng mưa lớn dần)
  openA: 5.95, openB: 6.55,        // đẩy cửa mở rộng 78°
  barOff: 6.3,                  // tay rời thanh đẩy
  fobA: 7.25, fobB: 7.6,         // tay phải giơ chìa khoá điều khiển
  fobPress: 7.71,                // bấm mở khoá: bíp bíp, đèn xi-nhan nháy 2 lần
  fobDown: 8.0,
  handleA: 8.8, handleB: 9.2,  // tay trái tới tay nắm cửa xe
  pull: 9.27,                    // kéo tay nắm (tiếng lách cách)
  doorA: 9.3, doorB: 9.95,       // cửa xe mở 62°
  sit: 11.5,                     // ngồi xuống ghế (lò xo ghế)
  innerA: 11.9, innerB: 12.2,    // với tay nắm trong của cửa
  shutA: 12.2, slam: 12.65,        // kéo cửa đóng sập
  keyA: 16.1, keyIn: 16.45,        // tay phải đưa chìa vào ổ khoá
  turnA: 16.53, turnB: 16.75,       // vặn chìa
  power: 16.65,                    // táp-lô sáng
  crankA: 16.77, crankB: 17.2,   // củ đề quay, máy nổ
  lights: 17.25,                  // đèn pha bật
  wipe: 17.5,                   // cần gạt quét một lượt
  outA: 6.25, outB: 7.25,          // ra khỏi phòng: phơi sáng tăng dần
  relA: 9.65, relB: 10.0,         // buông tay nắm ngoài
  inCarA: 10.65, inCarB: 11.45,      // chui vào xe (tiếng mưa đổi)
  seatA: 10.85, seatB: 11.6,       // ngồi xuống
  wheelA: 17.15, wheelB: 17.75,    // hai tay lên vô lăng
  steps: [0.35, 0.78, 6.6, 7.0, 7.45, 7.79, 8.13, 8.47, 8.79, 10.2, 10.6],
  stepFloor: ["tile", "tile", "tile", "concrete", "concrete", "asphalt", "asphalt", "asphalt", "asphalt", "asphalt", "asphalt"],
};

// ---------------------------------------------------------------- C08c (clip riêng 4,5 s, nối liền sau C08b, cùng thế giới, cùng đồng hồ Lot):
// tay phải kéo cần số xuống D → lăn bánh → rẽ trái qua hông bắc của đồn → ra đường hạt 9, tăng tốc tới 13 m/s = khung đầu C09.
// scripts/mile14_c08c_assets.py đọc khối này bằng regex (khoá bắt đầu bằng "c" để không trùng LTL).
export const C08C_DURATION_S = 4.5;
export const CTL = {
  cStart: 18.6667,               // = khung 560 (ngay sau khung cuối C08b)
  cHandA: 18.95, cHandB: 19.25,  // tay phải rời vô lăng tới núm cần số
  cGearA: 19.3, cGearB: 19.45,   // kéo cần xuống D ("cách" ở cGearB)
  cBackA: 19.5, cBackB: 19.85,   // tay phải về lại vô lăng (2 giờ)
  cRoll: 19.55,                  // nhả phanh, xe lăn
  cClock: 20.2,                  // đồng hồ trên táp-lô 2:16 → 2:17
  cWipe: 20.55,                  // gạt nước quét một lượt
  cTurnA: 20.9, cTurnB: 22.5,    // rẽ trái (theo quãng đường, ghi lại để dựng tiếng lốp)
  cAsphaltEnd: 22.8,             // bánh rời mặt nhựa sang đường đất
  cEnd: 23.1667,                 // = khung 695 = khung đầu C09 (đồng hồ chung 0); C08c = khung 560…694
};
// đường xe (hệ thế giới Lot, gốc hệ xe = tâm đáy xe): đi thẳng 4 m, cong trái bán kính 5 m (đoạn chuyển cong 1,6 m), rồi thẳng hướng +x
const C_S1 = 4.0, C_R = 5.0, C_RAMP = 1.6, C_S2 = C_S1 + C_RAMP + (Math.PI / 2) * C_R;
const cSpeed = (u: number) => 5.2 * smooth(u, CTL.cRoll - CTL.cStart, 2.1) + 7.8 * smooth(u, 3.0, C08C_DURATION_S); // m/s, u = t − cStart
const cKappa = (s: number) => Math.min(smooth(s, C_S1, C_S1 + C_RAMP), 1 - smooth(s, C_S2 - C_RAMP, C_S2)); // độ cong / (1/R)
const PATH = (() => {
  const out: { x: number; z: number; psi: number; s: number }[] = [];
  let x = -4.8, z = 0.9, psi = 0, s = 0; const dt = 1 / 240;
  for (let i = 0; i <= C08C_DURATION_S * 240; i++) {
    out.push({ x, z, psi, s });
    const u = i * dt, ds = cSpeed(u + dt / 2) * dt;
    psi += (cKappa(s + ds / 2) / C_R) * ds; x += Math.sin(psi) * ds; z += Math.cos(psi) * ds; s += ds;
  }
  return out;
})();
const carPose = (t: number) => {
  const f = clamp01((t - CTL.cStart) / C08C_DURATION_S) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(f)), k = f - i;
  const a = PATH[i], b = PATH[i + 1];
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), psi: lerp(a.psi, b.psi, k), s: lerp(a.s, b.s, k) };
};
const poseM = (t: number) => { const p = carPose(t); return new THREE.Matrix4().makeTranslation(p.x, -0.3, p.z).multiply(new THREE.Matrix4().makeRotationY(p.psi)); };
const PEND = PATH[PATH.length - 1];
// góc vô lăng (rad, âm = rẽ trái) + lái nhẹ trên đường như C09 (steerAt), bằng 0 đúng ở khung cuối
const cSteer = (t: number) => {
  const u = t - CTL.cStart, tau = t - CTL.cEnd, p = carPose(t);
  return -deg(110) * cKappa(p.s) + deg(3 * Math.sin(tau * 0.9) + 2 * Math.sin(tau * 2.3)) * (cSpeed(u) / 13) * smooth(u, 3.9, 4.4);
};
const kDrive = (t: number) => smooth(t, 21.4, CTL.cEnd); // ánh sáng / mưa / sương chuyển dần sang bộ của C09

// ---------------------------------------------------------------- bố cục
const CAR_C: V3 = [-4.8, -0.3, 0.9]; // tâm đáy xe (mặt đất bãi), mũi xe +z
const GROUND_Y = -0.3;
const CAB_Z = 0.09; // Crown Vic: ghế lùi 18 cm (mắt ngay sau trụ A như xe thật) // Cruiser (hệ C09: nhìn -z, lái bên trái) → hệ xe: (x, y, z) ↦ (-x, y, CAB_Z - z)
const cabToCar = (p: V3): V3 => [-p[0], p[1], CAB_Z - p[2]];
const carToW = (p: V3): V3 => [CAR_C[0] + p[0], CAR_C[1] + p[1], CAR_C[2] + p[2]];
const cabToW = (p: V3) => carToW(cabToCar(p));
const cabDirW = (v: THREE.Vector3) => new THREE.Vector3(-v.x, v.y, -v.z);
const SEAT_EYE = cabToW(EYE_L);
const CAB_W = new THREE.Matrix4().makeTranslation(CAR_C[0], CAR_C[1], CAR_C[2] + CAB_Z).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); // hệ Cruiser → thế giới (xe đứng yên) // (-4.43, 0.87, 1.12)
// cửa lái (hệ xe): hộp cắt + bản lề
// ổ khoá: IGN_CAB trong Keys.tsx (dùng chung với Drive.tsx)
const STOOP = { x0: -2.2, x1: -1.28, z0: 0.15, z1: 1.9, step: 0.3 }; // thềm bê tông + bậc x -2.5…-2.2

// ---------------------------------------------------------------- C14b–C14d (clip riêng 10,8 s, nối sau C14) + C15–C16 (5 s): chế độ "arrive".
// Đồng hồ ta: 0 = khung đầu C14b = đồng hồ Drive ARR_T0 (17,7 s). Xe vẫn đứng yên ở CAR_C; thế giới Drive (đường hạt 9, rừng,
// lối rẽ, bán tải, xe Cole) trôi ngược theo arrPose (Drive.tsx). Trạng thái cũ của Lot (ngồi, chìa cắm, cửa đóng) giữ ở t = cEnd.
// scripts/mile14_c14b_assets.py đọc khối này bằng regex (khoá bắt đầu bằng "a").
let ARR = -1;
export const ARRIVE_DURATION_S = 10.8, C15L_DURATION_S = 5.0;
// C17–C19 (Cole sau lưng, nói chuyện) và C20–C21 (vòng đầu bán tải, soi ghế phụ): tiếp tục cùng đồng hồ arrive, cùng thế giới C15
export const C17_T = ARRIVE_DURATION_S + C15L_DURATION_S, C20_T = C17_T + TALK_DURATION_S, C21_END = C20_T + CABIN_DURATION_S;
// C22–C25 (cuốn sổ): vẫn cúi ở cửa kính ghế phụ; tay trái rút cuốn sổ bìa xanh dưới tay áo khoác, đưa lên trước mặt, mở bìa, lật 3 trang nhật ký đi rừng,
// trang cuối: „2:15 – Call the night detective.“, dưới là „MI 12“ gạch hai lần. Đèn pin (tay phải, giơ qua mép cửa) rọi trang giấy.
// Khối NB dạng JSON (scripts/mile14_c22_assets.py đọc): giây tính từ đầu C22; lineN = lúc bắt đầu file giọng out/audio/mile14-c22/0N-*.mp3
export const NB = {"dur": 16.6, "steps": [0.55, 0.95, 1.85, 2.6, 2.95], "latch": 1.5, "dooropen": 1.55, "line1": 4.23, "grasp": 3.75, "rustle": 4.03, "open": [6.68, 6.98], "flips": [7.03, 7.25, 7.47], "line2": 7.88, "push": [7.63, 8.53], "line3": 11.46, "reveal": [12.63, 13.18], "line4": 13.23};
export const C22_T = C21_END, C26_T = C22_T + NB.dur;
// C26–C28 (điện thoại của Cole): hạ sổ, quay sang Cole (đứng chếch trái sau lưng); túi áo ngực phải của Cole sáng + rung; Cole liếc xuống,
// tay phải rút điện thoại nửa chừng (màn hình „UNKNOWN – MI 12“, quay ra ngoài); tôi bước 2 bước lại gần, nhìn thẳng vào túi áo;
// ngón cái Cole tắt máy, nhét sâu vào túi, ngẩng lên nói quá nhanh. Khối PH dạng JSON (scripts/mile14_c26_assets.py đọc): giây từ đầu C26
export const PH = {"dur": 6.4, "buzz": [0.25, 2.5], "turn": [0.25, 1.3], "steps": [1.4, 1.92], "glance": [1.15, 1.55], "reach": [1.2, 1.75], "pull": [1.75, 2.2], "line5": 2.55, "decline": 4.12, "stow": [4.3, 4.85], "drop": [4.85, 5.5], "lookup": [4.3, 4.6], "line6": 4.45};
export const C26_END = C26_T + PH.dur;
// C29–C35 (bùn, dấu chân, cú va chạm): đèn pin quét bùn từ cửa xe ra mép rừng (không dấu chân) → lướt qua ủng Cole (sạch, khô) →
// dấu giày của TÔI in rõ → chỗ Cole đứng trống trơn → 1 s im lặng tuyệt đối (nhìn Cole) → bán tải tự rú còi, nháy đèn, cửa phụ tự sập + khoá →
// lùi một bước, rọi vào cabin (trống) "Who did that?!" → Cole giơ hai tay, lùi 2 bước "Nobody touched it! Back off!"
// Khối MU dạng JSON (scripts/mile14_c29_assets.py đọc): giây từ đầu C29
export const MU = {"dur": 17.5, "down": [0.0, 0.7], "line7": 0.6, "sweep": [1.0, 3.9], "boots": [4.2, 4.9], "line8": 5.05, "prints": [6.0, 6.7], "line9": 6.86, "empty": [8.1, 8.7], "stare": [9.6, 10.1], "silence": [10.15, 11.15], "impact": 11.15, "flashes": [[11.15, 11.35], [11.5, 11.7]], "horn": [11.15, 11.95], "slam": [11.15, 11.33], "lock": 11.4, "back": [11.7, 12.2], "mystep": 11.86, "cabin": [11.25, 11.75], "line10": 12.25, "tocole": [13.6, 14.2], "hands": [13.65, 14.25], "colesteps": [13.75, 14.15], "line11": 14.5};
export const C29_T = C26_END, C36_T = C29_T + MU.dur;
// C36–C40 (tấm bạt): 2 bước tới cửa sổ sau bên phụ, đèn pin dừng trên tấm bạt (lõm dài, nước đọng) "Something's under that tarp." →
// tay trái vươn qua bậu cửa tới mép bạt → tay trái Cole chộp cổ tay tôi, kéo xuống → camera giật xuống hai bàn tay → ngước lên mặt Cole (0,6 m)
// "Don't touch it. Wait for the tow." / "Who called a tow?" → Cole quay đầu nhìn ra đường, camera nhìn theo: xa xa hai đèn pha chậm lại, dừng, tắt.
// Khối TA dạng JSON (scripts/mile14_c36_assets.py đọc): giây từ đầu C36
export const TA = {"dur": 14.8, "turn": [0.0, 0.7], "steps": [0.45, 0.95], "tarp": [0.6, 1.3], "line12": 1.6, "reach": [3.75, 4.5], "grab": 4.45, "pull": [4.55, 5.3], "hands": [4.5, 4.75], "face": [5.4, 6.0], "line13": 6.0, "line14": 9.05, "coleturn": [11.0, 11.6], "follow": [11.3, 12.3], "car": [10.2, 13.0], "carstop": 13.0, "caroff": 13.8, "line_end": 14.8};
export const C36_END = C36_T + TA.dur;
// C41–C46 (radio): radio trên vai trái rè, đèn xanh, Mari: Cole báo có mặt lúc 2:05 → ngước chậm lên mặt Cole "The call came at two-fifteen." →
// đứng im, chỉ thở "You were here before anyone called." → tay phải Cole từ từ đưa lên, dừng cạnh radio "Turn off your radio." →
// mép khung: dưới tấm bạt một màn hình sáng xuyên lớp nhựa „Calling: Alder Falls Sheriff“ → radio sáng xanh lần cuối dưới ngón tay Cole: "Line two is ringing again."
// Khối RA dạng JSON (scripts/mile14_c41_assets.py đọc): giây từ đầu C41; dứt câu cuối là cắt sang thẻ kết C47
export const RA = {"dur": 18.1, "squelch": [0.0, 0.35], "line15": 0.4, "glance": [0.0, 0.9], "coleglance": [0.5, 1.0], "rise": [4.9, 6.4], "line16": 5.1, "line17": 7.8, "hand": [10.0, 12.2], "line18": 10.75, "edge": [12.9, 13.8], "tarpphone": [13.2, 13.35], "rustle": 13.3, "squelch2": [14.55, 14.7], "line19": 14.7};
export const C41_T = C36_END, C41_END = C41_T + RA.dur;
export const ATL = {
  aWipe: 0.35,                    // hạ mắt từ gương về kính lái, gạt nước quét (= 17,7 + 0,35 trong WIPES_ABS)
  aTurnA: 0.6, aTurnB: 3.5,       // rẽ phải vào đường đất (vô lăng theo arrKappa)
  me: [3.0, 5.59],                // TÔI: "That's Cole's unit. Lights off." (C14b.mp3, 2,59 s)
  aClock: 4.0,                    // đồng hồ táp-lô 2:17 → 2:18
  aStop: 5.7,                     // xe dừng hẳn (khựng đầu)
  aGearA: 5.85, aGearB: 6.3,      // tay phải lên cần số, đẩy lên P ("cạch" ở aGearB)
  aBeltA: 6.45, aBeltB: 6.8, aFlashUp: 7.2, // rút đèn pin ở thắt lưng phải, đưa lên đùi
  aInnerA: 6.9, aInnerB: 7.25, aPull: 7.35, // tay trái tới lẫy mở phía trong, kéo ("cạch" chốt cửa)
  aCrackB: 7.55, aPushB: 7.95, aOpenB: 8.35, // cửa hé 9° → tay đẩy tới 28° → cửa tự mở hết 46°
  aOutA: 8.0, aStand: 9.2,        // xoay người, bước ra, đứng dậy
  aFlashOn: 9.05,                 // bật đèn pin (ngón cái, "tách")
  aGrabA: 9.1, aShutA: 9.35, aRel: 9.65, aSlam: 9.85, // tay trái nắm khung kính cửa, kéo đóng, buông, cửa sập
  aClockA: 8.6, aClockB: 10.6,    // chữ nhỏ "2:18 AM" góc trên trái
  steps: [8.62, 9.12, 9.45, 9.75, 10.3], // bước chân (sỏi/bùn ướt)
};
export const arrSteer = (ta: number) => steerAt(ARR_T0 + ta) * (1 - smooth(ta, 0, 0.6)) + deg(110) * arrKappa(arrPose(ta).s + 1.2); // rẽ phải: dương
const arrDoor = (ta: number) => {
  if (ta < ATL.aShutA) {
    const o = deg(9) * smooth(ta, ATL.aPull, ATL.aCrackB) + deg(19) * smooth(ta, ATL.aCrackB, ATL.aPushB) + deg(18) * smooth(ta, ATL.aPushB - 0.05, ATL.aOpenB);
    const u = ta - ATL.aOpenB + 0.08;
    const strap = u > 0 && u < 0.38 ? deg(1.2) * Math.sin(u * 30) * (1 - u / 0.38) : 0; // dây hãm cửa nảy nhẹ
    return o + strap;
  }
  const k = clamp01((ta - ATL.aShutA) / (ATL.aSlam - ATL.aShutA));
  const bounce = ta > ATL.aSlam && ta < ATL.aSlam + 0.12 ? deg(0.8) * Math.sin((ta - ATL.aSlam) * 52) * (1 - (ta - ATL.aSlam) / 0.12) : 0;
  return DOOR.open * (1 - k * k) + bounce;
};

// ---------------------------------------------------------------- góc mở cửa
const exitAngle = (t: number) => deg(16) * smooth(t, LTL.crackA, LTL.crackB) + deg(62) * smooth(t, LTL.openA, LTL.openB);
const carDoorAngle = (t: number) => {
  if (ARR >= 0) return arrDoor(ARR);
  const o = DOOR.open * smooth(t, LTL.doorA, LTL.doorB);
  const k = clamp01((t - LTL.shutA) / (LTL.slam - LTL.shutA));
  const bounce = t > LTL.slam && t < LTL.slam + 0.12 ? deg(0.8) * Math.sin((t - LTL.slam) * 52) * (1 - (t - LTL.slam) / 0.12) : 0;
  return t < LTL.shutA ? o : DOOR.open * (1 - k * k) + bounce;
};
const doorMatrix = (phi: number) => new THREE.Matrix4().makeTranslation(DOOR.hx, 0, DOOR.hz)
  .multiply(new THREE.Matrix4().makeRotationY(-phi)).multiply(new THREE.Matrix4().makeTranslation(-DOOR.hx, 0, -DOOR.hz));
const carM = new THREE.Matrix4().makeTranslation(...CAR_C);
const doorPtW = (p: V3, t: number) => new THREE.Vector3(...p).applyMatrix4(doorMatrix(carDoorAngle(t))).applyMatrix4(carM);
const exitBarW = (t: number) => {
  const a = exitAngle(t), D = EXIT_DOOR;
  const lz = D.barZ - D.z0 - 0.01, lx = 0.095; // điểm giữa thanh đẩy (hệ cánh cửa)
  return new THREE.Vector3(D.hingeX + lx * Math.cos(a) - lz * Math.sin(a), D.barY, D.z0 + 0.01 + lx * Math.sin(a) + lz * Math.cos(a));
};

// ---------------------------------------------------------------- camera: khoá hình (Hermite), bước chân nhún
type Key = { t: number; p: V3; yaw: number; pitch: number; stop?: boolean; by?: number }; // by: hướng thân (đầu liếc riêng)
const KEYS_LOT: Key[] = [
  { t: 0.0, p: [0.1, 1.6, 0.28], yaw: 118, pitch: -3 },
  { t: 0.5, p: [-0.38, 1.6, 0.78], yaw: 100, pitch: -9 },
  { t: 1.02, p: [-0.78, 1.58, 1.08], yaw: 92, pitch: -34, stop: true },
  { t: 1.42, p: [-0.86, 1.56, 1.08], yaw: 91, pitch: -28 },
  { t: 2.15, p: [-0.86, 1.55, 1.08], yaw: 128, pitch: -44, by: 91 },   // C08c: liếc xuống micro vai (đèn xanh) khi Mari gọi
  { t: 3.4, p: [-0.86, 1.55, 1.08], yaw: 126, pitch: -42, by: 91 },
  { t: 4.2, p: [-0.87, 1.56, 1.07], yaw: 93, pitch: -20, by: 91 },     // nhìn lại khe cửa
  { t: 5.95, p: [-0.88, 1.57, 1.07], yaw: 90, pitch: -18, stop: true },
  { t: 6.4, p: [-1.0, 1.6, 1.05], yaw: 92, pitch: -7 },
  { t: 6.9, p: [-1.5, 1.6, 1.02], yaw: 95, pitch: -11 },
  { t: 7.3, p: [-1.98, 1.6, 0.98], yaw: 93, pitch: -17 },
  { t: 7.81, p: [-2.72, 1.3, 0.9], yaw: 96, pitch: -12 },
  { t: 8.35, p: [-3.15, 1.3, 0.62], yaw: 114, pitch: -22 },
  { t: 8.83, p: [-3.5, 1.02, 0.48], yaw: 132, pitch: -46, stop: true }, // Crown Vic: tay nắm thấp hơn (0,8 m) → cúi người
  { t: 9.25, p: [-3.55, 1.0, 0.6], yaw: 134, pitch: -42 },
  { t: 9.95, p: [-3.5, 1.26, 0.52], yaw: 122, pitch: -18 },
  { t: 10.4, p: [-3.7, 1.25, 0.98], yaw: 150, pitch: -12 },
  { t: 10.8, p: [-3.86, 0.9, 0.86], yaw: 162, pitch: -20 },
  { t: 11.15, p: [-4.12, 0.9, 0.92], yaw: 172, pitch: -14 },
  { t: 11.6, p: [-4.43, 0.87, 0.94], yaw: 180, pitch: -6, stop: true },
  { t: 11.95, p: [-4.41, 0.87, 0.94], yaw: 214, pitch: -10 },
  { t: 12.3, p: [-3.9, 0.84, 1.12], yaw: 222, pitch: -20 }, // nghiêng người ra (cửa Crown Vic xa hơn)
  { t: 12.7, p: [-4.4, 0.87, 0.95], yaw: 208, pitch: -8 },
  { t: 13.25, p: [-4.42, 0.86, 0.94], yaw: 197, pitch: -26 },  // C08d: nhìn bộ đàm cầm trước ngực, bấm nói
  { t: 14.6, p: [-4.42, 0.86, 0.94], yaw: 194, pitch: -24 },
  { t: 15.6, p: [-4.43, 0.87, 0.94], yaw: 184, pitch: -9 },
  { t: 16.25, p: [-4.42, 0.86, 1.02], yaw: 175, pitch: -22 },
  { t: 16.95, p: [-4.42, 0.86, 1.03], yaw: 174, pitch: -24, stop: true },
  { t: 17.6, p: [-4.43, 0.87, 0.94], yaw: 180, pitch: -6 },
  { t: 18.65, p: [-4.43, 0.87, 0.94], yaw: 181, pitch: -5 },
  // C08c (xe đứng yên trong hệ này, thế giới trôi ngược): liếc xuống cần số → nhìn đường → nhìn theo khúc rẽ trái → hông đồn sáng đèn → đường
  { t: 19.05, p: [-4.43, 0.86, 0.95], yaw: 168, pitch: -24 },
  { t: 19.5, p: [-4.43, 0.86, 0.95], yaw: 169, pitch: -21 },
  { t: 19.95, p: [-4.43, 0.87, 0.94], yaw: 181, pitch: -7 },
  { t: 20.6, p: [-4.43, 0.87, 0.94], yaw: 188, pitch: -6 },
  { t: 21.15, p: [-4.42, 0.87, 0.94], yaw: 206, pitch: -6 },
  { t: 21.8, p: [-4.42, 0.87, 0.94], yaw: 214, pitch: -4 },
  { t: 22.3, p: [-4.43, 0.87, 0.94], yaw: 192, pitch: -6 },
  { t: 22.8, p: [-4.43, 0.87, 0.94], yaw: 181, pitch: -7 },
  { t: 23.1667, p: [-4.43, 0.87, 0.94], yaw: 181, pitch: -7 },
];
const keyVal = (k: Key) => [k.p[0], k.p[1], k.p[2], k.yaw, k.pitch, k.by ?? k.yaw];
const sampleKeys = (t: number, KEYS: Key[] = KEYS_LOT) => {
  const n = KEYS.length;
  if (t <= KEYS[0].t) return keyVal(KEYS[0]);
  if (t >= KEYS[n - 1].t) return keyVal(KEYS[n - 1]);
  let i = 0; while (KEYS[i + 1].t < t) i++;
  const tan = (j: number) => {
    const k = KEYS[j];
    if (k.stop || j === 0 || j === n - 1) return [0, 0, 0, 0, 0, 0];
    const a = keyVal(KEYS[j - 1]), b = keyVal(KEYS[j + 1]), dt = KEYS[j + 1].t - KEYS[j - 1].t;
    return a.map((v, c) => (b[c] - v) / dt);
  };
  const A = KEYS[i], B = KEYS[i + 1], dt = B.t - A.t, u = (t - A.t) / dt;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const a = keyVal(A), b = keyVal(B), ma = tan(i), mb = tan(i + 1);
  return a.map((v, c) => h00 * v + h10 * dt * ma[c] + h01 * b[c] + h11 * dt * mb[c]);
};
const camAt = (t: number) => {
  if (ARR >= 0) return arrCam(ARR);
  const [x, y0, z, yaw0, pitch0, by0] = sampleKeys(t);
  let y = y0, roll = 0, pitch = pitch0;
  LTL.steps.forEach((s, i) => {
    const g = Math.exp(-(((t - s) / 0.075) ** 2));
    y -= 0.022 * g; pitch -= 0.8 * g; roll += (i % 2 ? 0.9 : -0.9) * g;
  });
  // va chạm: đóng sập cửa → rung nhẹ; máy nổ → rung đều
  if (t > LTL.slam && t < LTL.slam + 0.25) pitch += 0.9 * Math.sin((t - LTL.slam) * 60) * (1 - (t - LTL.slam) / 0.25);
  const roll0 = 1 - smooth(t, CTL.cRoll, CTL.cRoll + 1.2); // rung máy nổ không tải → rung mặt đường khi chạy
  const idle = t > LTL.crankB ? 0.0015 * Math.sin(t * 52) * roll0 : t > LTL.crankA ? 0.004 * Math.sin(t * 31) : 0;
  y += idle;
  let yaw = yaw0, rollC = 0;
  if (t > CTL.cRoll) {
    const v = cSpeed(t - CTL.cStart), tau = t - CTL.cEnd;
    const bump = (0.0025 * Math.sin(tau * 23) + 0.0018 * Math.sin(tau * 37 + 1)) * (v / 13);
    y += bump; pitch += bump * 60;
    rollC = 2.2 * cKappa(carPose(t).s) * (v / 6); // xe nghiêng ra ngoài khúc cua
  }
  const br = 0.003 * Math.sin(t * 2.3);
  let pos: V3 = [x, y + br, z];
  yaw += 0.5 * Math.sin(t * 0.9); let rollO = roll + 0.4 * Math.sin(t * 1.3) + rollC;
  // 0,6 s cuối C08c: trộn sang đúng camera của C09 (Drive.tsx, đồng hồ chung τ = t − 23,15) → khung cuối = khung đầu C09
  const wB = smooth(t, CTL.cEnd - 0.6, CTL.cEnd);
  if (wB > 0) {
    const d = driveCamAt(t - CTL.cEnd), dp = cabToW(d.pos);
    pos = [lerp(pos[0], dp[0], wB), lerp(pos[1], dp[1], wB), lerp(pos[2], dp[2], wB)];
    yaw = lerp(yaw, d.yaw + 180, wB); pitch = lerp(pitch, d.pitch, wB); rollO = lerp(rollO, d.roll, wB);
  }
  return { pos, yaw, pitch, roll: rollO, bodyYaw: lerp(by0, 180, wB) };
};
// ---- camera C14b–C16 (hệ Lot, xe đứng yên). Toạ độ khoá theo hệ xe (x: phía cửa lái, z: mũi xe), mắt ngồi = cabToCar(EYE_L)
const AL = (x: number, y: number, z: number): V3 => carToW([x, y, z]);
const SEAT_L: V3 = [0.37, 1.17, 0.04];
const ARR_KEYS: Key[] = [
  { t: 0.0, p: AL(...SEAT_L), yaw: 181, pitch: -6 },
  { t: 0.6, p: AL(...SEAT_L), yaw: 181, pitch: -6 },        // mắt rời gương, nhìn kính lái (gạt nước quét)
  { t: 1.4, p: AL(...SEAT_L), yaw: 173, pitch: -6 },        // nhìn theo khúc rẽ phải
  { t: 2.2, p: AL(0.36, 1.17, 0.04), yaw: 161, pitch: -5 }, // nhìn vào đường đất
  { t: 3.0, p: AL(...SEAT_L), yaw: 170, pitch: -5 },
  { t: 3.4, p: AL(...SEAT_L), yaw: 178, pitch: -6 },        // 3,0–5,6: mắt dán vào bán tải / xe Cole (trộn bên dưới)
  { t: 5.7, p: AL(0.37, 1.16, 0.05), yaw: 180, pitch: -8, stop: true },
  { t: 6.05, p: AL(...SEAT_L), yaw: 167, pitch: -26 },      // liếc xuống cần số
  { t: 6.35, p: AL(...SEAT_L), yaw: 168, pitch: -22 },
  { t: 6.85, p: AL(0.36, 1.16, 0.05), yaw: 158, pitch: -30 }, // đèn pin rút lên từ thắt lưng
  { t: 7.15, p: AL(...SEAT_L), yaw: 226, pitch: -30 },      // quay sang lẫy mở cửa
  { t: 7.5, p: AL(...SEAT_L), yaw: 242, pitch: -28, stop: true },
  { t: 7.95, p: AL(0.43, 1.15, 0.05), yaw: 252, pitch: -18 }, // cửa mở: nhìn ra ngoài
  { t: 8.4, p: AL(0.8, 1.08, 0.02), yaw: 262, pitch: -36 },   // chui đầu ra, nhìn xuống sỏi bùn
  { t: 8.85, p: AL(1.1, 1.32, -0.02), yaw: 250, pitch: -22 },
  { t: 9.2, p: AL(1.25, 1.6, -0.05), yaw: 204, pitch: -16, stop: true }, // đứng dậy, quay về phía cửa để đóng
  { t: 9.6, p: AL(1.37, 1.6, -0.37), yaw: 196, pitch: -26 }, // nhìn tay kéo cửa
  { t: 9.9, p: AL(1.42, 1.6, -0.45), yaw: 190, pitch: -10, stop: true }, // lùi ra sau, cửa sập
  { t: 10.35, p: AL(1.47, 1.6, 0.0), yaw: 181, pitch: -6 },
  { t: 10.8, p: AL(1.5, 1.6, 0.3), yaw: 174, pitch: -4 },     // = khung đầu C15 (walkCamAt(0) trong hệ Lot)
];
export const kScene = (ta: number) => smooth(ta, 8.4, ARR_END);
const envArr = (ta: number) => carM.clone().multiply(arrPoseM(ta).invert()); // hệ Drive → hệ Lot
const sceneToLot = (p: V3, ta: number) => new THREE.Vector3(...p).applyMatrix4(W_SCENE).applyMatrix4(envArr(ta));
const ypTo = (from: V3, to: THREE.Vector3) => {
  const dx = to.x - from[0], dy = to.y - from[1], dz = to.z - from[2];
  return { yaw: (Math.atan2(-dx, -dz) * 180) / Math.PI, pitch: (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI };
};
const wrapTo = (a: number, ref: number) => a + 360 * Math.round((ref - a) / 360);
// camera C15 (Scene.tsx, đi bộ) trong hệ Lot: thế giới C15 = W_SCENE (hệ Drive) → hệ Lot; yaw + 180
const walkCamLot = (tw: number, ta: number) => {
  const w = walkCamAt(tw);
  const p = sceneToLot(w.pos, ta);
  return { pos: [p.x, p.y, p.z] as V3, yaw: w.yaw + 180, pitch: w.pitch, roll: w.roll };
};
// camera Scene.tsx (talk/cabin) trong hệ Lot
const sceneCamLot = (tl: number, m: "walk" | "talk" | "cabin", ta: number) => {
  const w = sceneCamAt(tl, m);
  const p = sceneToLot(w.pos, ta);
  return { pos: [p.x, p.y, p.z] as V3, yaw: w.yaw + 180, pitch: w.pitch, roll: w.roll };
};
type Cam = { pos: V3; yaw: number; pitch: number; roll: number };
const blendCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)],
  yaw: lerp(a.yaw, wrapTo(b.yaw, a.yaw), k), pitch: lerp(a.pitch, b.pitch, k), roll: lerp(a.roll, b.roll, k),
});
// sau C14d: C15–C16 đi bộ → C17–C19 nói chuyện → C20–C21 soi ghế phụ; 0,6 s đầu mỗi cảnh trộn từ camera cảnh trước (cảnh trước chạy tiếp)
const lateCam = (ta: number): Cam => {
  if (ta < C17_T) return walkCamLot(ta - ARR_END, ta);
  if (ta < C20_T) { const tl = ta - C17_T; return blendCam(walkCamLot(C15L_DURATION_S + tl, ta), sceneCamLot(tl, "talk", ta), smooth(tl, 0, 0.6)); }
  if (ta < C22_T) { const tl = ta - C20_T; return blendCam(sceneCamLot(TALK_DURATION_S + tl, "talk", ta), sceneCamLot(tl, "cabin", ta), smooth(tl, 0, 0.6)); }
  if (ta < C26_T) { const tl = ta - C22_T; return blendCam(sceneCamLot(CABIN_DURATION_S + tl, "cabin", ta), nbCamLot(tl, ta), smooth(tl, 0, 0.6)); }
  if (ta < C29_T) return phCamLot(ta - C26_T, ta);
  if (ta < C36_T) return muCamLot(ta - C29_T, ta);
  if (ta < C41_T) return taCamLot(ta - C36_T, ta);
  return raCamLot(ta - C41_T, ta);
};
// ---- C22–C25: cuốn sổ (mọi toạ độ ở hệ cảnh Scene.tsx, rồi đổi sang hệ Lot)
// 29.11 (chủ kênh): tay KHÔNG xuyên mép cửa/kính → kính ghế phụ đã hạ (Scene.tsx PASS_WIN); tay trái đi theo các điểm mốc
// phía trên mép cửa (cao hơn bậu cửa y 1,0) rồi mới hạ xuống sổ; sổ gắn cứng vào bàn tay trái từ lúc nắm; đèn pin gắn cứng vào tay phải
const vS = (a: V3) => new THREE.Vector3(...a);
const carDirS = (x: number, y: number, z: number) => vS(carW(x, y, z)).sub(vS(carW(0, 0, 0))).normalize();
const ROLL = deg(-2); // xe đỗ nghiêng 2° (Scene.tsx CarModel rotation z) — carW bỏ qua, ở đây tính cả
export const CL = (x: number, y: number, z: number) => vS(carW(x * Math.cos(ROLL) - y * Math.sin(ROLL), x * Math.sin(ROLL) + y * Math.cos(ROLL), z));
const CD = (x: number, y: number, z: number) => CL(x, y, z).sub(CL(0, 0, 0)).normalize();
const NB_W = 0.15, NB_H = 0.21, NB_T = 0.012; // sổ bỏ túi (m): rộng một trang, cao, dày
// 29.11 (chủ kênh, lần 2): MỞ CỬA ghế phụ rồi mới lấy sổ. Thứ tự: lùi ra sau mép cửa (ngoài bán kính cánh cửa) → tay trái nắm tay nắm,
// bật chốt → kéo cửa mở ~55° (lùi nửa bước) → buông → bước vào khe cửa → cúi → nhón mép sổ → rút ra → đứng thẳng, lùi ra xem sổ
const DT = { back: [0.25, 1.05], hand: [1.0, 1.45], latch: 1.5, open: [1.55, 2.35], rel: [2.3, 2.65], stepIn: [2.35, 3.1], lean: [2.9, 3.5], out: [4.05, 4.8] } as const;
const NB_GRASP = 3.75; // lúc các ngón khép vào mép sổ (sổ gắn vào tay trái từ đây)
const DOOR_OPEN = deg(55);
export const nbDoorAng = (tl: number) => {
  const u = clamp01((tl - DT.open[0]) / (DT.open[1] - DT.open[0]));
  return deg(2) * smooth(tl, DT.latch - 0.02, DT.latch + 0.05) + (DOOR_OPEN - deg(2)) * (1 - (1 - u) * (1 - u) * (1 - u)); // bật chốt hé 2°, rồi kéo mở (chậm dần)
};
// điểm trên cánh cửa (hệ xe) → hệ cảnh, theo góc mở
const doorPt = (p: V3, a: number) => { const v = new THREE.Vector3(...p).applyMatrix4(passDoorM(a)); return CL(v.x, v.y, v.z); };
const doorDir = (d: V3, a: number) => { const v = new THREE.Vector3(...d).transformDirection(passDoorM(a)); return CL(v.x, v.y, v.z).sub(CL(0, 0, 0)).normalize(); };
export const PASS_HANDLE: V3 = [-0.885, 0.93, 0.02]; // tay nắm ngoài cửa phụ (đối xứng tay nắm cửa lái car.fbx)
const nbEye0 = () => vS(sceneCamAt(CABIN_DURATION_S, "cabin").pos);
// nội suy Hermite qua các mốc (tiếp tuyến kiểu Catmull-Rom; mốc trong "stops" dừng hẳn)
const herm = (P: [number, THREE.Vector3][], tl: number, stops: number[] = []) => {
  if (tl <= P[0][0]) return P[0][1].clone();
  if (tl >= P[P.length - 1][0]) return P[P.length - 1][1].clone();
  let i = 0; while (P[i + 1][0] < tl) i++;
  const zero = (j: number) => j === 0 || j === P.length - 1 || stops.includes(P[j][0]);
  const [t0, p0] = P[i], [t1, p1] = P[i + 1], h = t1 - t0, u = (tl - t0) / h;
  const tan = (j: number) => zero(j) ? new THREE.Vector3() : P[j + 1][1].clone().sub(P[j - 1][1]).multiplyScalar(1 / (P[j + 1][0] - P[j - 1][0]));
  const m0 = tan(i).multiplyScalar(h), m1 = tan(i + 1).multiplyScalar(h);
  const u2 = u * u, u3 = u2 * u;
  return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.multiplyScalar(u3 - 2 * u2 + u)).add(p1.clone().multiplyScalar(-2 * u3 + 3 * u2)).add(m1.multiplyScalar(u3 - u2));
};
// mắt: cửa kính (cuối C21) → lùi ra sau mép cửa → lùi nửa bước khi cửa mở về phía mình → bước vào khe cửa → cúi vào → đứng thẳng, lùi ra xem sổ
const EYE_VIEW = () => CL(-1.32, 1.55, 0.2);
const EYE_KEYS = (): [number, THREE.Vector3][] => [
  [0.25, nbEye0()], [1.05, CL(-1.42, 1.6, -0.32)], [DT.open[0], CL(-1.42, 1.6, -0.32)], [2.2, CL(-1.52, 1.6, -0.4)],
  [3.1, CL(-1.3, 1.52, 0.22)], [3.5, CL(-1.02, 1.22, 0.2)], [DT.out[0], CL(-1.02, 1.22, 0.2)], [DT.out[1], EYE_VIEW()],
];
export const STEP_T = [0.55, 0.95, 1.85, 2.6, 2.95]; // chân chạm sỏi: 2 bước lùi, nửa bước lùi khi kéo cửa, 2 bước vào khe cửa
export const nbLean = (tl: number) => smooth(tl, DT.lean[0], DT.lean[1]) * (1 - smooth(tl, DT.out[0], DT.out[1]));
const nbEye = (tl: number) => {
  const K = EYE_KEYS();
  const E = herm(K, tl, [1.05, DT.open[0], 2.2, 3.5, DT.out[0]]);
  const inw = carDirS(1, 0, 0);
  const push = smooth(tl, NB.push[0], NB.push[1]);
  const br = 0.004 * Math.sin(tl * 2.3);
  const bob = STEP_T.reduce((a, s) => a - 0.022 * Math.exp(-(((tl - s) / 0.09) ** 2)), 0); // nhún khi chân chạm đất
  return E.add(inw.multiplyScalar(0.02 * push)).add(new THREE.Vector3(0, -0.01 * push + br + bob, 0));
};
const nbSeatM = () => new THREE.Matrix4().makeBasis(CD(0, 0, 1), CD(1, 0, 0), CD(0, 1, 0)).setPosition(CL(-0.62, 0.63 + NB_T + 0.006, 0.13));
// vị trí xem sổ (sửa 29.11 theo chủ kênh): cách mắt ~0,45 m theo hướng nhìn (trước là ~0,23 m, dí sát ống kính),
// hơi lệch trái khung hình, cao hơn dòng phụ đề
const NB_DIST = 0.38, NB_DOWN = 0.2, NB_LEFT = 0.05; // ~0,43 m trước mắt; xa hơn thì tay trái duỗi thẳng, sổ ngửa hẳn
const nbView = () => EYE_VIEW().add(carDirS(1, 0, 0).multiplyScalar(NB_DIST)).add(new THREE.Vector3(0, -NB_DOWN, 0)).add(carDirS(0, 0, 1).multiplyScalar(-NB_LEFT));
const nbViewM = (tl: number) => {
  const B = nbView(), e = nbEye(tl);
  const Z = e.clone().sub(B).normalize();
  let Y = new THREE.Vector3(0, 1, 0); Y = Y.sub(Z.clone().multiplyScalar(Y.dot(Z))).normalize();
  Y.applyAxisAngle(Y.clone().cross(Z).normalize(), deg(-12)); // ngửa nhẹ ra sau ~12°, mặt trang gần vuông góc tia nhìn
  const X = Y.clone().cross(Z).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const rv = smooth(tl, NB.reveal[0], NB.reveal[1]); // lộ dòng „MI 12": ngón cái đẩy sổ lên 3,5 cm
  B.add(new THREE.Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(0.035 * rv));
  B.y += Math.sin(tl * 1.7) * 0.003;
  return new THREE.Matrix4().compose(B, q, new THREE.Vector3(1, 1, 1));
};
// cách cầm (trong hệ trục sổ): p = điểm lòng bàn tay (REF.palm), f = hướng ngón, n = pháp tuyến lòng bàn tay
// PICK: nhón mép dưới — lòng bàn tay áp cạnh sổ, ngón chĩa xuống luồn dưới phần sổ thò ra, ngón cái đè mặt trên
// HOLD: đỡ sau lưng sổ ở góc dưới, ngón duỗi sau trang, ngón cái vòng mép (cách cầm C22 cũ chủ kênh đã xem)
type Hf = { p: THREE.Vector3; f: THREE.Vector3; n: THREE.Vector3 };
const HPICK: Hf = { p: new THREE.Vector3(0.045, -(NB_H / 2 + 0.02), -NB_T / 2), f: new THREE.Vector3(0, 0, -1), n: new THREE.Vector3(0, 1, 0) };
const hHold = (open: number): Hf => ({ p: new THREE.Vector3(lerp(0.07, -0.12, open), -0.085, -NB_T - 0.028), f: new THREE.Vector3(0.35, 1, 0).normalize(), n: new THREE.Vector3(0, 0, 1) });
const hBlend = (a: Hf, b: Hf, k: number): Hf => {
  const f = a.f.clone().lerp(b.f, k).normalize();
  let n = a.n.clone().lerp(b.n, k); n = n.sub(f.clone().multiplyScalar(n.dot(f))).normalize();
  return { p: a.p.clone().lerp(b.p, k), f, n };
};
const hFrame = (h: Hf) => new THREE.Matrix4().makeBasis(h.f, h.n, h.f.clone().cross(h.n)).setPosition(h.p);
const hApply = (M: THREE.Matrix4, h: Hf): Hf => ({ p: h.p.clone().applyMatrix4(M), f: h.f.clone().transformDirection(M), n: h.n.clone().transformDirection(M) });
// đường tay trái (điểm lòng bàn tay, hệ xe): cạnh người → qua khe cửa đã mở → trên cuốn sổ → nắm → nhấc lên → ra ngoài
const NB_KEYS: [number, V3][] = [
  [3.0, [-1.22, 1.02, 0.12]], [3.42, [-0.75, 0.88, 0.175]], [NB_GRASP, [0, 0, 0]],
  [4.03, [-0.75, 0.9, 0.175]], [4.5, [-1.06, 1.18, 0.16]],
];
const NB_VIEW_A = 4.55, NB_VIEW_B = 5.15; // ra khỏi ô cửa → đưa sổ lên trước mặt
const nbPathP = (tl: number) => {
  const g = hApply(nbSeatM(), HPICK).p;
  return herm(NB_KEYS.map(([t, p]) => [t, t === NB_GRASP ? g : CL(...p)] as [number, THREE.Vector3]), tl, [NB_GRASP]); // dừng hẳn lúc nắm
};
// kế hoạch tay trái: điểm/hướng bàn tay mong muốn (hệ cảnh), độ nắm, trọng số so với tư thế nghỉ, cách cầm hiện tại (trong hệ sổ)
export const nbHandPlan = (tl: number) => {
  const open = smooth(tl, NB.open[0], NB.open[1]);
  const kG = smooth(tl, 4.78, 5.33); // chỉnh lại tay: từ nhón mép → đỡ sau lưng sổ
  const grip = hBlend(HPICK, hHold(open), kG);
  const reach = hApply(nbSeatM(), HPICK); // hướng bàn tay khi với: ngón chĩa xuống, lòng bàn tay quay vào trong xe
  let p = nbPathP(tl), f = reach.f.clone(), n = reach.n.clone();
  // rút sổ từ dưới vạt áo khoác: nhấc mép gần trước, mép xa còn kéo lê dưới áo (sổ nghiêng 50°), ra khỏi xe thì nghiêng còn 20°
  const rise = tl > NB_GRASP ? Math.max(0, p.y - hApply(nbSeatM(), HPICK).p.y) : 0; // mép xa giữ nguyên độ cao khi mép gần nhấc lên
  const tilt = Math.min(deg(50), Math.asin(Math.min(1, rise / 0.22))) - deg(30) * smooth(tl, 4.1, 4.4);
  if (tilt !== 0) { const az = CD(0, 0, 1); f.applyAxisAngle(az, -tilt); n.applyAxisAngle(az, -tilt); }
  const kV = smooth(tl, NB_VIEW_A, NB_VIEW_B);
  if (kV > 0) {
    const v = hApply(nbViewM(tl), grip);
    p = p.lerp(v.p, kV); f = f.clone().lerp(v.f, kV).normalize(); n = n.clone().lerp(v.n, kV); n = n.sub(f.clone().multiplyScalar(n.dot(f))).normalize();
  }
  const close = smooth(tl, NB_GRASP - 0.1, NB_GRASP + 0.06);
  return {
    p, f, n, grip, open, kG,
    w: smooth(tl, 2.75, 3.1),
    g: lerp(lerp(0.12, 0.48, close), 0.0, kG), th: lerp(lerp(0.15, 0.55, close), 0.35, kG),
    attached: tl >= NB_GRASP,
  };
};
// tâm sổ dự kiến (cho hướng nhìn và tia đèn pin)
const nbBookC = (tl: number) => {
  if (tl < NB_GRASP) return new THREE.Vector3(NB_W / 2, 0, 0).applyMatrix4(nbSeatM());
  const pl = nbHandPlan(tl);
  const M = new THREE.Matrix4().makeBasis(pl.f, pl.n, pl.f.clone().cross(pl.n)).setPosition(pl.p).multiply(hFrame(pl.grip).invert());
  return new THREE.Vector3(NB_W / 2, 0, 0).applyMatrix4(M);
};
export const nbState = (tl: number) => ({ open: smooth(tl, NB.open[0], NB.open[1]), flips: NB.flips.map((f) => smooth(tl, f, f + 0.32)), rv: smooth(tl, NB.reveal[0], NB.reveal[1]) });
const nbLook = (tl: number) => {
  const vm = nbViewM(tl), st = nbState(tl);
  const X = new THREE.Vector3(1, 0, 0).transformDirection(vm), Y = new THREE.Vector3(0, 1, 0).transformDirection(vm), c = new THREE.Vector3().setFromMatrixPosition(vm);
  const seat = CL(-0.4, 0.62, 0.12);
  // nhìn: ghế (= cuối C21) → tay nắm cửa → mép cửa đang mở → lòng ghế → cuốn sổ → theo sổ trong tay → dòng 2:15 → dòng MI 12
  const text = c.clone().add(X.clone().multiplyScalar(0.035)).add(Y.clone().multiplyScalar(-0.04 + 0.035 * st.rv));
  const a = nbDoorAng(tl);
  const L = seat.lerp(doorPt(PASS_HANDLE, a), smooth(tl, 0.45, 1.1));
  L.lerp(doorPt([-0.88, 1.0, 0.25], a), smooth(tl, DT.open[0], DT.open[0] + 0.4));
  L.lerp(nbBookC(0).add(CD(1, 0, 0).multiplyScalar(0.25)), smooth(tl, 2.4, 3.0));
  L.lerp(nbBookC(tl).add(CD(1, 0, 0).multiplyScalar(0.12 * nbLean(tl))), smooth(tl, NB_GRASP - 0.25, NB_GRASP + 0.3));
  // nhìn hơi phải và thấp hơn dòng chữ → cuốn sổ nằm lệch trái, cao hơn phụ đề
  L.lerp(text, smooth(tl, NB.open[1], NB.push[1]));
  return L;
};
const nbCamLot = (tl: number, ta: number): Cam => {
  const e = nbEye(tl), L = nbLook(tl);
  const p = sceneToLot([e.x, e.y, e.z], ta), q = sceneToLot([L.x, L.y, L.z], ta);
  const yp = ypTo([p.x, p.y, p.z], q);
  return { pos: [p.x, p.y, p.z], yaw: yp.yaw + 0.5 * Math.sin(tl * 0.9), pitch: yp.pitch, roll: 0.4 * Math.sin(tl * 1.3) };
};
// ---- C26–C28: điện thoại của Cole (hệ cảnh)
const COLE_C = () => vS(carW(-2.6, 0, -0.95));
const COLE_FACE = () => vS(carW(-1.3, 0, 0.1)); // Cole nhìn về chỗ tôi đứng (như C22)
const phFrame = () => { // hệ thân Cole: F = mặt trước, Rt = bên phải của Cole, U = lên
  const C = COLE_C(), f = COLE_FACE().sub(C); f.y = 0; f.normalize();
  const U = new THREE.Vector3(0, 1, 0);
  return { C, F: f, Rt: f.clone().cross(U).normalize(), U };
};
const phPocket = () => { const { C, F, Rt, U } = phFrame(); return C.clone().add(U.clone().multiplyScalar(1.27)).add(F.clone().multiplyScalar(0.13)).add(Rt.clone().multiplyScalar(0.09)); };
const phEye1 = () => { // 2 bước lại gần: còn ~0,8 m tới ngực Cole, theo đường thẳng từ chỗ đọc sổ tới Cole (ngoài tầm quét cánh cửa)
  const { C, F } = phFrame(), e0 = nbEye(NB.dur);
  const e = C.clone().add(F.clone().multiplyScalar(0.8)); e.y = e0.y + 0.02; return e;
};
const phEye = (tl: number) => {
  const e0 = nbEye(NB.dur), e1 = phEye1();
  const E = herm([[0, e0], [PH.steps[0] - 0.1, e0], [PH.steps[1] + 0.25, e1]], tl, [PH.steps[0] - 0.1]);
  const bob = PH.steps.reduce((a, s) => a - 0.022 * Math.exp(-(((tl - s) / 0.09) ** 2)), 0);
  return E.add(new THREE.Vector3(0, bob + 0.004 * Math.sin((NB.dur + tl) * 2.3), 0));
};
const phLook = (tl: number) => {
  const { C, U } = phFrame();
  const L = nbLook(NB.dur);
  L.lerp(C.clone().add(U.clone().multiplyScalar(1.3)), smooth(tl, PH.turn[0], PH.turn[1])); // quay sang Cole (ngực)
  L.lerp(phPocket().add(U.clone().multiplyScalar(0.06)), smooth(tl, PH.glance[0], PH.pull[1])); // nhìn thẳng vào túi áo / điện thoại
  L.lerp(C.clone().add(U.clone().multiplyScalar(1.5)), smooth(tl, PH.lookup[0] + 0.1, PH.drop[0] + 0.2)); // ngẩng lên mặt Cole (chìm trong tối)
  return L;
};
// trạng thái điện thoại cho Scene.tsx (Person): cao rút lên (m), trọng số tay, sáng túi, màn hình, rung, cúi đầu, ngón cái
export const phState = (tl: number) => {
  const buzzOn = tl >= PH.buzz[0] && tl < PH.buzz[1] && ((tl - PH.buzz[0]) % 0.9) < 0.55; // rung 0,55 s, nghỉ 0,35 s; hồi rung cuối hết trước câu thoại (màn hình vẫn sáng tới lúc tắt)
  const pull = smooth(tl, PH.pull[0], PH.pull[1]), stow = smooth(tl, PH.stow[0], PH.stow[1]);
  return {
    rise: 0.085 * pull * (1 - stow) - 0.025 * stow, tilt: deg(16) * pull * (1 - stow),
    k: smooth(tl, PH.reach[0], PH.reach[1]) * (1 - smooth(tl, PH.drop[0], PH.drop[1])),
    glow: tl >= PH.buzz[0] && tl < PH.decline ? (buzzOn ? 1 : 0.75) : 0,
    screen: tl < PH.decline ? 1 : 0, jit: buzzOn ? 0.0025 : 0,
    head: 0.3 * smooth(tl, PH.glance[0], PH.glance[1]) * (1 - smooth(tl, PH.lookup[0], PH.lookup[1])),
    thumb: Math.exp(-(((tl - PH.decline + 0.06) / 0.1) ** 2)), t: tl,
  };
};
// trạng thái tay/đầu Cole theo đồng hồ arrive (C26 trở đi)
const coleState = (ta: number) => {
  if (ta < C29_T) return phState(ta - C26_T);
  const s = { ...phState(PH.dur), hidePocket: true }, tl = ta - C29_T; // từ C29: túi áo + máy không còn vai trò, Cole cúi/nghiêng người thì túi vẽ rời sẽ lệch → không vẽ
  if (ta < C36_T) return { ...s, t: PH.dur + tl, up: 0 }; // giơ tay: động tác Terrified (coleMix)
  const t2 = ta - C36_T;
  if (ta < C41_T) return { ...s, t: PH.dur + tl, up: 1 - smooth(t2, 0.2, 0.9), grab: taGrab(t2), turn: 0, head: 0 }; // ngoái nhìn đường: động tác Look Over Shoulder (coleMix)
  const t3 = ta - C41_T, r = raReach(t3);
  const g0 = taGrab(TA.dur);
  return { ...s, t: PH.dur + tl, up: 0, grab: { ...g0, k: g0.k * (1 - smooth(t3, 0.3, 0.9)) }, turn: 0,
    head: 0.28 * smooth(t3, RA.coleglance[0], RA.coleglance[1]) * (1 - smooth(t3, RA.rise[0], RA.rise[1])),
    reachR: { p: r.p, f: r.f, n: r.n, k: r.k } };
};
// động tác thật của Cole (Mixamo) theo đồng hồ arrive: trọng số từng clip; phần còn lại là động tác nói chuyện đứng yên (C17–C25)
const coleMix = (ta: number): ColeMix | null => {
  if (ta < C26_T) return null;
  const idleT = (ta - C26_T) % 4, out: ColeMix = [];
  const add = (clip: ColeMix[number]["clip"], t: number, w: number) => { if (w > 0.001) out.push({ clip, t, w }); };
  let terr = 0, back = 0, look = 0, reach = 0, backT = 0, terrT = 0, lookT = 0, reachT = 0;
  if (ta >= C29_T) {
    const tl = ta - C29_T;
    // C34: lùi hai bước (0,42 m ≈ 0,42 s của clip bước lùi), vừa lùi vừa giơ tay
    back = smooth(tl, MU.colesteps[0] - 0.2, MU.colesteps[0]) * (1 - smooth(tl, MU.colesteps[1] + 0.05, MU.colesteps[1] + 0.3));
    backT = 0.42 * THREE.MathUtils.clamp((tl - MU.colesteps[0] + 0.15) / (MU.colesteps[1] - MU.colesteps[0] + 0.25), 0, 1);
    // C35 "Back off!": Terrified, hai tay giơ che trước ngực, đầu cúi về phía tôi; trôi rất chậm trong đoạn nhìn thẳng của clip
    terr = 0.85 * smooth(tl, MU.hands[0] - 0.1, MU.hands[1]);
    terrT = 1.55 + 0.12 * Math.max(0, tl - MU.hands[0]);
  }
  if (ta >= C36_T) {
    const t2 = ta - C36_T;
    terr *= 1 - smooth(t2, 0.2, 1.1); // hạ tay khi tôi quay đi
    look = smooth(t2, TA.coleturn[0] - 0.1, TA.coleturn[1] + 0.3); // C40: ngoái qua vai trái nhìn ra đường
    lookT = 1.1 * smooth(t2, TA.coleturn[0] - 0.1, TA.coleturn[1] + 0.3) + 0.15 * Math.max(0, t2 - TA.coleturn[1] - 0.3);
  }
  if (ta >= C41_T) {
    const t3 = ta - C41_T;
    look *= 1 - smooth(t3, 0.0, 0.8); // quay lại nhìn tôi
    lookT = Math.min(1.9, lookT);
    back = 0.8 * smooth(t3, 0.55, 0.75) * (1 - smooth(t3, 1.5, 1.8)); backT = 0.25 * THREE.MathUtils.clamp((t3 - 0.6) / 1.0, 0, 1); // lùi nửa bước
    reach = smooth(t3, RA.hand[0] - 0.2, RA.hand[0] + 0.4); // C44: đưa tay phải lên (IK chỉnh đúng nút radio ở cuối)
    reachT = 0.8 + 2.2 * THREE.MathUtils.clamp((t3 - RA.hand[0]) / (RA.hand[1] - RA.hand[0]), 0, 1);
  }
  const wIdle = smooth(ta, C26_T, C26_T + 0.3);
  add("terr", terrT, terr); add("lookL", lookT, look * (1 - terr)); add("back", backT, back * (1 - terr * 0.5)); add("reach", reachT, reach);
  const used = out.reduce((a, m) => a + m.w, 0);
  add("idle", idleT, Math.max(0, wIdle - used));
  return out;
};
const phCamLot = (tl: number, ta: number): Cam => {
  const e = phEye(tl), L = phLook(tl);
  const p = sceneToLot([e.x, e.y, e.z], ta), q = sceneToLot([L.x, L.y, L.z], ta);
  const yp = ypTo([p.x, p.y, p.z], q), T = NB.dur + tl;
  return { pos: [p.x, p.y, p.z], yaw: yp.yaw + 0.5 * Math.sin(T * 0.9), pitch: yp.pitch, roll: 0.4 * Math.sin(T * 1.3) }; // khung 0 = khung cuối C22 (cùng mắt, cùng điểm nhìn)
};
// ---- C29–C35: bùn, dấu chân, cú va chạm (hệ cảnh)
const muColeAt = (tl: number) => { const { C, F } = phFrame(); return C.clone().sub(F.clone().multiplyScalar(0.42 * smooth(tl, MU.colesteps[0] - 0.15, MU.colesteps[1] + 0.1))); }; // Cole lùi 2 bước
const muSweep = (s: number) => CL(-1.9 - s, 0, 0.35); // dọc mặt bùn từ chân cửa phụ ra mép rừng (−x của xe)
const muEye = (tl: number) => {
  const e1 = phEye1(), { F } = phFrame(), T = NB.dur + PH.dur + tl;
  const back = e1.clone().add(F.clone().multiplyScalar(0.32)).add(CD(-1, 0, 0).multiplyScalar(0.12)); // lùi một bước khỏi Cole, chếch ra xa xe
  const E = herm([[0, e1], [MU.back[0], e1], [MU.back[1], back]], tl, [MU.back[0]]);
  const bob = -0.022 * Math.exp(-(((tl - MU.mystep) / 0.09) ** 2));
  const hold = 1 - 0.7 * (smooth(tl, MU.silence[0] - 0.1, MU.silence[0] + 0.1) * (1 - smooth(tl, MU.impact, MU.impact + 0.05))); // nín thở
  return E.add(new THREE.Vector3(0, bob + hold * 0.004 * Math.sin(T * 2.3), 0));
};
const MU_PRINT_C26 = () => nbEye(STEP_T[2]).setY(0).lerp(nbEye(STEP_T[1]).setY(0), 0.5); // dấu giày của tôi chỗ lùi lại mở cửa (cách ~1,5 m, khỏi phải cúi sát)
const muLook = (tl: number) => {
  const { C, U } = phFrame(), Cn = muColeAt(tl);
  const L = C.clone().add(U.clone().multiplyScalar(1.5)); // cuối C28: mặt Cole
  L.lerp(muSweep(0), smooth(tl, MU.down[0], MU.down[1]));
  L.lerp(muSweep(6.5), smooth(tl, MU.sweep[0], MU.sweep[1]));
  L.lerp(Cn.clone().add(U.clone().multiplyScalar(0.06)), smooth(tl, MU.boots[0], MU.boots[1])); // ủng Cole
  L.lerp(MU_PRINT_C26(), smooth(tl, MU.prints[0], MU.prints[1])); // dấu giày của tôi
  L.lerp(Cn.clone().add(CD(0, 0, -1).multiplyScalar(0.25)), smooth(tl, MU.empty[0], MU.empty[1])); // chỗ Cole đứng: trống trơn
  L.lerp(Cn.clone().add(U.clone().multiplyScalar(1.52)), smooth(tl, MU.stare[0], MU.stare[1])); // nhìn mặt Cole
  L.lerp(CL(-0.45, 0.85, 0.15), smooth(tl, MU.cabin[0], MU.cabin[1])); // rọi vào cabin qua ô cửa phụ
  L.lerp(Cn.clone().add(U.clone().multiplyScalar(1.45)), smooth(tl, MU.tocole[0], MU.tocole[1]));
  return L;
};
const muAim = (tl: number) => { // đèn pin: theo chỗ nhìn, nhưng khi nhìn mặt Cole thì hạ xuống ngực (mặt trong tối)
  const L = muLook(tl), { U } = phFrame(), Cn = muColeAt(tl);
  const face = smooth(tl, MU.stare[0], MU.stare[1]) * (1 - smooth(tl, MU.cabin[0], MU.cabin[1])) + smooth(tl, MU.tocole[0], MU.tocole[1]);
  return L.lerp(Cn.clone().add(U.clone().multiplyScalar(0.7)), Math.min(1, face));
};
const muCamLot = (tl: number, ta: number): Cam => {
  const e = muEye(tl), L = muLook(tl);
  const p = sceneToLot([e.x, e.y, e.z], ta), q = sceneToLot([L.x, L.y, L.z], ta);
  const yp = ypTo([p.x, p.y, p.z], q), T = NB.dur + PH.dur + tl;
  const still = 1 - 0.8 * smooth(tl, MU.silence[0] - 0.2, MU.silence[0]) * (1 - smooth(tl, MU.impact, MU.impact + 0.05));
  const u = tl - MU.impact, jolt = u > 0 && u < 0.6 ? Math.exp(-u * 7) : 0; // giật mình: rung mạnh
  return { pos: [p.x, p.y, p.z], yaw: yp.yaw + still * 0.5 * Math.sin(T * 0.9) + 2.6 * jolt * Math.sin(u * 47), pitch: Math.max(-36, yp.pitch) + 2.0 * jolt * Math.sin(u * 61 + 1), roll: still * 0.4 * Math.sin(T * 1.3) + 1.5 * jolt * Math.sin(u * 37) };
};
export const muTruck = (tl: number) => ({
  door: 1 - smooth(tl, MU.slam[0], MU.slam[1]) ** 2, // cửa phụ tự sập (tăng tốc tới lúc đóng)
  flash: MU.flashes.reduce((a, [x, y]) => Math.max(a, tl >= x && tl < y ? 1 : 0), 0),
});
// ---- C36–C40: tấm bạt (hệ cảnh)
const TA_COLE = () => CL(-1.35, 0, -1.25); // Cole bước lại sát (khi tôi đang nhìn vào xe)
const taColeAt = (tl: number) => muColeAt(MU.dur).lerp(TA_COLE(), smooth(tl, 1.4, 3.2)).setY(0);
const taEye = (tl: number) => {
  const e0 = muEye(MU.dur), e1 = CL(-1.28, 1.6, -0.74), T = NB.dur + PH.dur + MU.dur + tl;
  const E = herm([[0, e0], [0.2, e0], [1.15, e1]], tl, [0.2]);
  const lean = smooth(tl, TA.reach[0], TA.reach[1] - 0.2) * (1 - smooth(tl, TA.pull[0], TA.pull[1])); // nghiêng về phía cửa sổ khi với
  const bob = TA.steps.reduce((a, st) => a - 0.022 * Math.exp(-(((tl - st) / 0.09) ** 2)), 0);
  return E.add(CD(1, 0, 0).multiplyScalar(0.1 * lean)).add(new THREE.Vector3(0, bob - 0.05 * lean + 0.004 * Math.sin(T * 2.3), 0));
};
// lòng bàn tay trái của tôi: cạnh hông → qua bậu cửa sổ sau → (bị chộp) → bị kéo xuống giữa hai người
export const taPalm = (tl: number) => herm([
  [TA.reach[0], CL(-1.4, 0.75, -0.55)], [TA.reach[0] + 0.35, CL(-1.2, 1.05, -0.8)], [TA.grab, CL(-1.06, 1.1, -0.83)],
  [TA.pull[1], CL(-1.3, 0.98, -0.98)],
], tl, [TA.grab]);
const taPalmF = (tl: number) => CD(1, -0.35, 0).lerp(CD(0.6, -0.2, -0.6), smooth(tl, TA.pull[0], TA.pull[1])).normalize();
// tay trái Cole ôm cổ tay tôi từ trên xuống: ngón vòng ngang qua cổ tay, lòng bàn tay úp xuống
export const taGrab = (tl: number) => {
  const pm = taPalm(Math.max(tl, TA.grab)), f = taPalmF(Math.max(tl, TA.grab));
  const wrist = pm.clone().sub(f.clone().multiplyScalar(0.1));
  const across = f.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(); // ngang cổ tay
  return { p: [wrist.x, wrist.y + 0.02, wrist.z] as V3, f: [across.x, across.y - 0.3, across.z] as V3, n: [0, -1, 0] as V3, k: smooth(tl, TA.grab - 0.22, TA.grab) };
};
const taLook = (tl: number) => {
  const { U } = phFrame(), Cn = taColeAt(tl);
  const L = muColeAt(MU.dur).add(U.clone().multiplyScalar(1.45));
  L.lerp(vS(carW(...TARP_C)).add(CD(-0.35, 0, 0).multiplyScalar(1)).setY(0.95), smooth(tl, TA.turn[0], TA.turn[1])); // quay về cửa sổ sau
  L.lerp(vS(carW(...TARP_C)).setY(0.72), smooth(tl, TA.tarp[0], TA.tarp[1])); // tấm bạt
  L.lerp(taPalm(Math.max(tl, TA.grab)).add(new THREE.Vector3(0, -0.05, 0)), smooth(tl, TA.hands[0], TA.hands[1])); // giật xuống hai bàn tay
  L.lerp(Cn.clone().add(U.clone().multiplyScalar(1.5)), smooth(tl, TA.face[0], TA.face[1])); // ngước lên mặt Cole
  L.lerp(taFarCar(tl).setY(1.2), smooth(tl, TA.follow[0], TA.follow[1])); // nhìn theo Cole ra đường
  return L;
};
const taAim = (tl: number) => { // đèn pin: tấm bạt → hai bàn tay → hạ xuống ngực Cole (mặt trong tối) → hạ thấp khi nhìn ra đường
  const { U } = phFrame(), Cn = taColeAt(tl);
  const L = taLook(tl);
  L.lerp(Cn.clone().add(U.clone().multiplyScalar(0.8)), smooth(tl, TA.face[0], TA.face[1]));
  return L.lerp(taEye(tl).add(CD(0, 0, 1).multiplyScalar(1.2)).setY(0.1), smooth(tl, TA.follow[0], TA.follow[1]));
};
// xe ở xa trên đường (hệ cảnh, phía đường lớn +z): chạy chậm lại, dừng, tắt đèn
export const taFarCar = (tl: number) => {
  const u = smooth(tl, TA.car[0], TA.carstop);
  return new THREE.Vector3(0.3, 0.75, lerp(62, 40, 1 - (1 - u) * (1 - u))); // trên đường đất phía sau xe tuần tra của tôi, lệch trái nó ~14° trong khung
};
const taCamLot = (tl: number, ta: number): Cam => {
  const e = taEye(tl), L = taLook(tl);
  const p = sceneToLot([e.x, e.y, e.z], ta), q = sceneToLot([L.x, L.y, L.z], ta);
  const yp = ypTo([p.x, p.y, p.z], q), T = NB.dur + PH.dur + MU.dur + tl;
  const u = tl - TA.grab, jolt = u > 0 && u < 0.5 ? Math.exp(-u * 8) : 0;
  return { pos: [p.x, p.y, p.z], yaw: yp.yaw + 0.5 * Math.sin(T * 0.9) + 1.2 * jolt * Math.sin(u * 40), pitch: Math.max(-40, yp.pitch) + 1.5 * jolt * Math.sin(u * 53), roll: 0.4 * Math.sin(T * 1.3) };
};
// ---- C41–C46: radio (hệ cảnh)
const raEye = (tl: number) => { const T = NB.dur + PH.dur + MU.dur + TA.dur + tl; return taEye(TA.dur).add(new THREE.Vector3(0, 0.005 * Math.sin(T * 2.3) - 0.003 * Math.sin(T * 1.1), 0)); };
// radio kẹp vai trái (hệ cảnh), theo hướng nhìn ngang của mắt: trái 13 cm, dưới 20 cm, trước 10 cm (như BodyRig micP)
const raMic = (tl: number) => {
  const e = raEye(tl), L = raLookRaw(tl), f = L.clone().sub(e); f.y = 0; f.normalize();
  const r = f.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  return e.clone().add(r.multiplyScalar(-0.13)).add(new THREE.Vector3(0, -0.2, 0)).add(f.multiplyScalar(0.1));
};
// C41: Cole buông cổ tay, lùi nửa bước (0,85 m); C44 ("Turn off your radio") bước lại 20 cm khi với tay lên radio
export const raColeAt = (tl: number) => {
  const c = taColeAt(TA.dur), e = taEye(TA.dur), d = c.clone().sub(e); d.y = 0; d.normalize();
  return c.add(d.multiplyScalar(0.36 * smooth(tl, 0.6, 1.6) - 0.18 * smooth(tl, RA.hand[0], RA.hand[0] + 0.8))).setY(0);
};
const raFace = (tl: number) => { const { U } = phFrame(); return raColeAt(tl).add(U.clone().multiplyScalar(1.5)); };
const raLookRaw = (tl: number) => raFace(tl).lerp(vS(carW(...TARP_C)).setY(0.8), 0.33 * smooth(tl, RA.edge[0], RA.edge[1])); // hơi xoay về phía xe: ô cửa sổ sau vào mép khung
const raLook = (tl: number) => {
  const L = taLook(TA.dur); // cuối C40: xe ở xa
  const e0 = raEye(0), fw = raLookRaw(0).sub(e0).setY(0).normalize();
  const mic = raMic(0).add(fw.multiplyScalar(0.35)).add(new THREE.Vector3(0, -0.3, 0)); // radio ở mép dưới trái khung
  L.lerp(mic, smooth(tl, RA.glance[0], RA.glance[1])); // liếc xuống radio
  return L.lerp(raLookRaw(tl), smooth(tl, RA.rise[0], RA.rise[1])); // ngước chậm lên mặt Cole
};
const raCamLot = (tl: number, ta: number): Cam => {
  const e = raEye(tl), L = raLook(tl);
  const p = sceneToLot([e.x, e.y, e.z], ta), q = sceneToLot([L.x, L.y, L.z], ta);
  const yp = ypTo([p.x, p.y, p.z], q), T = NB.dur + PH.dur + MU.dur + TA.dur + tl;
  const still = 1 - 0.75 * smooth(tl, RA.rise[1], RA.rise[1] + 0.5); // C43: đứng im, chỉ rung theo nhịp thở
  return { pos: [p.x, p.y, p.z], yaw: yp.yaw + still * 0.5 * Math.sin(T * 0.9), pitch: Math.max(-42, yp.pitch) + 0.25 * Math.sin(T * 2.3), roll: still * 0.4 * Math.sin(T * 1.3) };
};
export const raRadioOn = (tl: number) => (tl >= RA.squelch[0] && tl < RA.line15 + 4.4) || (tl >= RA.squelch2[0] && tl < RA.dur);
// tay phải Cole tới sát radio trên vai trái tôi (dừng cách 4 cm), ngón trỏ chĩa vào nút
const raReach = (tl: number) => {
  const m = raMic(tl), e = raEye(tl), { U } = phFrame();
  const from = raColeAt(tl).add(U.clone().multiplyScalar(1.1));
  const f = m.clone().sub(from).normalize();
  const p = m.clone().sub(f.clone().multiplyScalar(0.05));
  return { p: [p.x, p.y, p.z] as V3, f: [f.x, f.y, f.z] as V3, n: [0, -1, 0] as V3, k: smooth(tl, RA.hand[0], RA.hand[1]) * 0 + (tl < RA.hand[0] ? 0 : Math.min(1, (tl - RA.hand[0]) / (RA.hand[1] - RA.hand[0])) ** 0.8) , e };
};
// dấu giày của TÔI (hệ cảnh): các bước C20 (vòng đầu xe), C22 (lùi, vào khe cửa), C26 (2 bước tới Cole), C34 (lùi một bước); [x, z, hướng, trái/phải, lúc in]
export const myPrints = (): [number, number, number, number, number][] => {
  const out: [number, number, number, number, number][] = [];
  const pts: [THREE.Vector3, number][] = [];
  for (let i = 1; i <= 6; i++) { const c = sceneCamAt(0.15 + (2.65 * i) / 6, "cabin").pos; pts.push([new THREE.Vector3(c[0], 0, c[2]), C20_T + 0.15 + (2.65 * i) / 6]); }
  STEP_T.forEach((st) => pts.push([nbEye(st).setY(0), C22_T + st]));
  PH.steps.forEach((st) => pts.push([phEye(st + 0.2).setY(0), C26_T + st]));
  pts.push([muEye(MU.back[1]).setY(0), C29_T + MU.mystep]);
  TA.steps.forEach((st) => pts.push([taEye(st + 0.15).setY(0), C36_T + st]));
  pts.forEach(([p, at], i) => {
    const nx = pts[Math.min(pts.length - 1, i + 1)][0], pv = pts[Math.max(0, i - 1)][0];
    const d = nx.clone().sub(pv); const yaw = Math.atan2(d.x, d.z) || 0;
    const side = i % 2 ? 1 : -1, off = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(0.09 * side);
    out.push([p.x + off.x, p.z + off.z, yaw, side, at]);
  });
  return out;
};
// hệ cảnh (Scene.tsx) → hệ Lot
const sceneM = (ta: number) => envArr(ta).multiply(W_SCENE);
const toLot = (v: THREE.Vector3, ta: number) => v.clone().applyMatrix4(sceneM(ta));
const dirLot = (v: THREE.Vector3, ta: number) => v.clone().transformDirection(sceneM(ta));
// sổ do BodyRig ghi (khung hình hiện tại): ma trận hệ Lot
const NBREF = { m: new THREE.Matrix4(), ...nbState(0) };
const blendMat = (a: THREE.Matrix4, b: THREE.Matrix4, k: number) => {
  const pa = new THREE.Vector3(), qa = new THREE.Quaternion(), sa = new THREE.Vector3(), pb = new THREE.Vector3(), qb = new THREE.Quaternion(), sb = new THREE.Vector3();
  a.decompose(pa, qa, sa); b.decompose(pb, qb, sb);
  return new THREE.Matrix4().compose(pa.lerp(pb, k), qa.slerp(qb, k), new THREE.Vector3(1, 1, 1));
};
// chữ trên cuốn sổ: nạp DejaVu Sans từ public/fonts (máy Mac/Windows không có sẵn phông này)
let fontsReady: Promise<void> | null = null;
const loadFonts = () => (fontsReady ??= Promise.all(([["fonts/DejaVuSans.ttf", "normal"], ["fonts/DejaVuSans-Bold.ttf", "bold"]] as const).map(([f, w]) =>
  new FontFace("DejaVu Sans", `url(${staticFile(f)})`, { weight: w }).load().then((ff) => { document.fonts.add(ff); }))).then(() => undefined));
let XCHK = false; // prop xchk: in kiểm tra va chạm ra console
const arrCam = (ta: number) => {
  if (ta >= ARR_END) { const w = lateCam(ta); return { ...w, bodyYaw: w.yaw }; }
  const [x, y0, z, yaw0, pitch0, by0] = sampleKeys(ta, ARR_KEYS);
  let y = y0, pitch = pitch0, yaw = yaw0, roll = 0;
  // 3,0–5,6 s: mắt dán vào bán tải đỗ lệch lề (cabin), liếc sang xe Cole tắt đèn phía sau nó lúc nói "Cole's unit", rồi về bán tải
  const pk = sceneToLot([TRUCK.x, 1.25, TRUCK.z], ta), ck = sceneToLot([-1.4, 0.95, -9.5], ta);
  const a = ypTo([x, y, z], pk), c = ypTo([x, y, z], ck);
  const kP = smooth(ta, 2.7, 3.4) * (1 - smooth(ta, 5.55, 5.95));
  const kC = smooth(ta, 3.35, 3.8) * (1 - smooth(ta, 4.9, 5.35));
  yaw = lerp(yaw, wrapTo(lerp(a.yaw, wrapTo(c.yaw, a.yaw), kC), yaw), kP); pitch = lerp(pitch, lerp(a.pitch, c.pitch, kC) - 2, kP);
  // chuyển động xe: rung mặt đường, nghiêng ra ngoài khúc cua phải, khựng khi dừng; máy nổ không tải khi đứng
  const v = Math.max(0, arrSpeed(ta)), T = ARR_T0 + ta;
  const bump = (0.0025 * Math.sin(T * 23) + 0.0018 * Math.sin(T * 37 + 1)) * (v / 13) * (1 + 0.6 * smooth(ta, 0.9, 1.6)); // đường đất xóc hơn
  const seated = 1 - smooth(ta, ATL.aOutA, ATL.aStand);
  y += bump * seated; pitch += bump * 60 * seated;
  roll -= 2.2 * arrKappa(arrPose(ta).s) * (v / 6);
  pitch -= 1.4 * Math.exp(-(((ta - ATL.aStop - 0.05) / 0.12) ** 2)); // chúi đầu khi phanh dừng
  y += 0.0012 * Math.sin(ta * 52) * smooth(ta, ATL.aStop, ATL.aStop + 0.3) * seated;
  // bước chân xuống sỏi
  ATL.steps.forEach((s, i) => { const g = Math.exp(-(((ta - s) / 0.075) ** 2)); y -= 0.022 * g; pitch -= 0.8 * g; roll += (i % 2 ? 0.9 : -0.9) * g; });
  if (ta > ATL.aSlam && ta < ATL.aSlam + 0.25) pitch += 0.7 * Math.sin((ta - ATL.aSlam) * 60) * (1 - (ta - ATL.aSlam) / 0.25);
  const br = 0.003 * Math.sin(T * 2.3);
  yaw += 0.5 * Math.sin(T * 0.9); roll += 0.4 * Math.sin(T * 1.3);
  let pos: V3 = [x, y + br, z];
  // 0,6 s đầu: từ đúng camera cuối C14 (Drive.tsx, nhìn gương) chuyển sang
  const wA = 1 - smooth(ta, 0, 0.6);
  if (wA > 0) {
    const d = driveCamAt(T), dp = cabToW([d.pos[0], d.pos[1], d.pos[2] - carZ(T)]);
    pos = [lerp(pos[0], dp[0], wA), lerp(pos[1], dp[1], wA), lerp(pos[2], dp[2], wA)];
    yaw = lerp(yaw, d.yaw + 180, wA); pitch = lerp(pitch, d.pitch, wA); roll = lerp(roll, d.roll, wA);
  }
  // 0,6 s cuối: trộn sang đúng camera C15 → khung cuối C14d = khung đầu C15
  const wB = smooth(ta, ARR_END - 0.6, ARR_END);
  if (wB > 0) {
    const w = walkCamLot(ta - ARR_END, ta);
    pos = [lerp(pos[0], w.pos[0], wB), lerp(pos[1], w.pos[1], wB), lerp(pos[2], w.pos[2], wB)];
    yaw = lerp(yaw, wrapTo(w.yaw, yaw), wB); pitch = lerp(pitch, w.pitch, wB); roll = lerp(roll, w.roll, wB);
  }
  return { pos, yaw, pitch, roll, bodyYaw: by0 };
};
const CameraRig: React.FC<{ t: number; ext?: number[] }> = ({ t, ext }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = lerp(lerp(1.0, 1.3, smooth(t, LTL.outA, LTL.outB)), 1.5, kDrive(t)); // trong phòng: như C08; C08c → như C09
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2(0x080c12, lerp(0.035, 0.045, kDrive(t)));
    scene.background = new THREE.Color(0x04070a);
    if (ARR >= 0) { // C14d: bước ra khỏi xe → ánh sáng/sương dần sang bộ của C15 (Scene.tsx)
      const k = kScene(ARR);
      gl.toneMappingExposure = lerp(1.5, 1.0, k);
      scene.fog = new THREE.FogExp2(new THREE.Color(0x080c12).lerp(new THREE.Color(0x0a0f16), k).getHex(), lerp(0.045, 0.055, k));
      scene.background = new THREE.Color(0x04070a).lerp(new THREE.Color(0x05080c), k);
    }
    const { pos, yaw, pitch, roll } = camAt(t);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.rotation.order = "YXZ";
    cam.rotation.set(deg(pitch), deg(yaw), deg(roll));
    cam.fov = VFOV; cam.near = 0.02; cam.far = 120;
    cam.layers.enable(1);
    if (ext) { cam.position.set(ext[0], ext[1], ext[2]); cam.lookAt(ext[3], ext[4], ext[5]); } // ảnh thử: máy quay ngoài
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }, [camera, gl, scene, t, ext, ARR]);
  return null;
};

// ---------------------------------------------------------------- xe tuần tra (car.fbx), cửa lái tách bằng mặt phẳng cắt
const CAR_LEN = 4.45;
export const fitCar = (g: THREE.Object3D) => {
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g);
  g.scale.multiplyScalar(CAR_LEN / bb.getSize(new THREE.Vector3()).z);
  g.updateMatrixWorld(true);
  const bb2 = new THREE.Box3().setFromObject(g);
  const c = bb2.getCenter(new THREE.Vector3());
  g.position.sub(new THREE.Vector3(c.x, bb2.min.y, c.z));
  const w = new THREE.Group(); w.add(g); return w;
};
const Patrol: React.FC<{ t: number; src: THREE.Group }> = ({ t, src }) => {
  const glow = useGlow();
  const decal = useDecalTex();
  const lampMats = useMemo(() => [] as { m: THREE.Material; kind: keyof CarState }[], []);
  const local = useMemo(() => doorPlanesLocal(), []);
  const doorPlanes = useMemo(() => local.map((p) => p.clone()), [local]);
  const { body, door } = useMemo(() => {
    prepPolice(src);
    const state: CarState = { lamps: 0, tail: 0, amber: 0 };
    const bodyPlanes = local.map((p) => p.clone().negate().applyMatrix4(carM)); // thân xe: bỏ phần trong hộp cửa
    const inv = { value: carM.clone().invert() };
    return { body: buildCarCopy(src, bodyPlanes, true, false, state, lampMats, inv), door: buildCarCopy(src, doorPlanes, false, true, state, lampMats, inv) };
  }, [src, local, doorPlanes, lampMats]);
  // trạng thái đèn
  const phi = carDoorAngle(t);
  const dM = doorMatrix(phi);
  const dW = carM.clone().multiply(dM);
  local.forEach((p, i) => doorPlanes[i].copy(p).applyMatrix4(dW));
  const lightsOn = smooth(t, LTL.lights, LTL.lights + 0.08);
  const flash = [0, 1].some((k) => t > LTL.fobPress + 0.04 + k * 0.32 && t < LTL.fobPress + 0.2 + k * 0.32) ? 1 : 0;
  for (const { m, kind } of lampMats) {
    if (kind === "lamps") (m as THREE.MeshBasicMaterial).color.set("#fff3dc").multiplyScalar(0.06 + 0.94 * lightsOn);
    if (kind === "tail") (m as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 * lightsOn;
    if (kind === "amber") (m as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 * flash;
    if (kind === "mix") { const u = m.userData.u; u.uLamp.value = Math.max(lightsOn, flash * 0.5); u.uTail.value = Math.max(lightsOn, flash); }
  }
  const dome = ARR >= 0 ? (ARR > ATL.aPull ? 1 - smooth(ARR, ATL.aSlam + 0.4, ATL.aSlam + 1.6) : 0) : t > LTL.doorA + 0.05 ? 1 - smooth(t, LTL.slam + 0.4, LTL.slam + 1.2) : 0;
  const heads = useMemo(() => [0, 1].map(() => { const l = new THREE.SpotLight("#fff1d6", 260, 50, deg(26), 0.45, 1.6); l.target.position.set(0, -1.2, 12); l.add(l.target); return l; }), []);
  const kD = kDrive(t);
  heads.forEach((l) => { l.intensity = 260 * lightsOn; l.distance = lerp(50, 70, kD); l.angle = deg(lerp(26, 24, kD)); l.target.position.set(0, lerp(-1.2, -1.6, kD), lerp(12, 14, kD)); }); // C09: đèn pha xa hơn, chụm hơn
  const idle = ARR >= 0 ? 0.002 * Math.sin(ARR * 52) * smooth(ARR, ATL.aStop, ATL.aStop + 0.3) // dừng: máy nổ không tải
    : (t > LTL.crankB ? 0.003 * Math.sin(t * 52) : t > LTL.crankA ? 0.006 * Math.sin(t * 33) : 0) * (1 - smooth(t, CTL.cRoll, CTL.cRoll + 1.2));
  const u = t - CTL.cStart;
  const pw = smooth(t, LTL.power, LTL.power + 0.1);
  const cab = useMemo<CabLot>(() => ({ power: 0, wipes: [LTL.wipe, CTL.cWipe] as readonly number[], clock: "2:16", ws: { b: [0, 0.945, CAB_Z - 1.0] as V3, a: Math.atan2(0.7, 0.41), k: Math.hypot(0.7, 0.41) / Math.hypot(0.41, 0.46) }, roofY: 1.33 }), []); // kính chắn gió Crown Vic: chân z 1.0 / y 0.94, đỉnh z 0.3 / y 1.35
  cab.power = pw;
  cab.tAbs = t - CTL.cEnd; // đồng hồ chung của chuỗi (0 = khung đầu C09) → giọt mưa trên kính liền mạch
  cab.steer = t > CTL.cStart ? cSteer(t) : 0;
  cab.speed = u > 0 ? cSpeed(u) : 0;
  cab.gear = smooth(t, CTL.cGearA, CTL.cGearB);
  cab.clock = t < CTL.cClock ? "2:16" : "2:17";
  // C14b–C16: đồng hồ Drive (mưa, giọt trên kính liền với C14), vô lăng/tốc độ theo đường rẽ, về số P, gương phản chiếu thật
  const tR = ARR >= 0 ? ARR_T0 + ARR : t; // thời gian cho hạt mưa (cùng pha với Drive.tsx)
  const vR = ARR >= 0 ? Math.max(0, arrSpeed(ARR)) : u > 0 ? cSpeed(u) : 0;
  let tCab = t;
  if (ARR >= 0) {
    cab.tAbs = ARR_T0 + ARR; cab.steer = arrSteer(ARR); cab.speed = vR; cab.gear = 1 - smooth(ARR, ATL.aGearA + 0.2, ATL.aGearB);
    cab.clock = ARR < ATL.aClock ? "2:17" : "2:18"; cab.mirror = ARR < ATL.aOutA + 0.2; // ra khỏi xe: bỏ gương thật + nửa sau cabin (chỉ dựng để thấy qua gương, nhô qua mui) cab.wipes = [1000 + ATL.aWipe]; tCab = 1000 + ARR;
  }
  return (
    <group position={CAR_C}>
      <group position={[0, idle, 0]}>
        <primitive object={body} />
        <group matrixAutoUpdate={false} matrix={dM}>
          <primitive object={door} />
          {/* chữ SHERIFF + sao trên mặt ngoài cửa */}
          <mesh position={[0.953, 0.58, 0.45]} rotation={[0, Math.PI / 2, deg(-1.5)]}>
            <planeGeometry args={[0.9, 0.34]} />
            <meshStandardMaterial map={decal} transparent roughness={0.4} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          {/* tay nắm ngoài: thanh kéo đen có 2 chân, hốc lõm phía sau */}
          <DoorHardware />
        </group>
        {/* nội thất C09 */}
        <group position={[0, 0, CAB_Z]} rotation={[0, Math.PI, 0]}>
          <Cruiser t={tCab} lot={{ ...cab }} />
          {/* như C09: chùm đèn pha mờ, mưa sáng trong luồng đèn, mưa quanh xe (đậm dần khi rời bãi), ánh pha hắt lề phải */}
          <Beams t={tR} cz={0} op={lightsOn} />
          <BeamRain t={tR} cz={0} v={vR} op={lightsOn} />
          <Rain t={tR} cz={0} v={vR} op={kD} />
          <pointLight position={[1.2, 0.7, -2.2]} color="#ffdcae" intensity={2.2 * lightsOn} distance={7} decay={2} />
          <Ignition t={t} keyIn={LTL.keyIn} crankA={LTL.crankA} fobPress={LTL.fobPress} angle={turnAngle(t)} />
        </group>
        {/* đèn trần khi cửa mở */}
        <pointLight position={[0.2, 1.25, 0.1]} color="#ffdcb0" intensity={0.9 * dome} distance={2.6} decay={2} />
        {/* đèn pha + quầng */}
        {[-0.66, 0.66].map((x, i) => (
          <group key={x} position={[x, 0.61, 2.44]}>
            <sprite scale={[1.1, 1.1, 1]} position={[0, 0, 0.06]}><spriteMaterial map={glow} color="#ffe6c0" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.85 * lightsOn} /></sprite>
            <primitive object={heads[i]} />
          </group>
        ))}
        {/* xi-nhan nháy khi bấm mở khoá */}
        {[[-0.82, 0.6, 2.1], [0.82, 0.6, 2.1], [-0.78, 0.78, -2.45], [0.78, 0.78, -2.45]].map((p, i) => (
          <sprite key={i} position={p as V3} scale={[0.5, 0.5, 1]}><spriteMaterial map={glow} color="#ffa030" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.8 * flash} /></sprite>
        ))}
        {flash > 0 && <pointLight position={[0.95, 0.65, 2.1]} color="#ff9a30" intensity={1.2} distance={3} decay={2} />}
        {/* vũng nước dưới xe (ở lại bãi khi xe lăn đi: chỉ tới lúc lăn bánh, nằm khuất dưới xe) */}
        <mesh visible={t < CTL.cRoll + 0.4} position={[0.1, 0.012, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.5, 40]} />
          <meshPhysicalMaterial color="#0b1013" roughness={0.03} metalness={0.1} clearcoat={1} transparent opacity={0.75} />
        </mesh>
      </group>
    </group>
  );
};
// ổ khoá điện (hệ Cruiser) + chìa đã cắm (sau keyIn): đầu chìa xoay theo tay
const turnAngle = (t: number) => deg(62) * smooth(t, LTL.turnA, LTL.turnB) - deg(12) * smooth(t, LTL.crankB, LTL.crankB + 0.15); // vặn tới START rồi nhả về ON
// chìa khoá trong tay (ma trận từ PovBody)
const HeldKeys: React.FC<{ t: number; kref: { m: THREE.Matrix4; on: boolean } }> = ({ t, kref }) => {
  const g = useMemo(() => new THREE.Group(), []);
  g.matrixAutoUpdate = false; g.matrix.copy(kref.m); g.visible = kref.on;
  return <primitive object={g}><KeyBunch t={t} mode="hand" keyIn={LTL.keyIn} crankA={LTL.crankA} fobPress={LTL.fobPress} /></primitive>;
};

// ---------------------------------------------------------------- đôi tay + thân (Remy)
type FlashRef = { m: THREE.Matrix4; on: boolean; lp: THREE.Vector3; lt: THREE.Vector3; i: number };
const BodyRig: React.FC<{ t: number; src: THREE.Group; kref: { m: THREE.Matrix4; on: boolean }; mref: { p: THREE.Vector3; q: THREE.Quaternion }; fref: FlashRef }> = ({ t, src, kref, mref, fref }) => {
  const { camera, scene } = useThree();
  const rig = useMemo<RemyRig>(() => buildRemyRig(src), [src]);
  const { r, g, bones, rest, primary, L, R, eyeMid, syncDup } = rig;
  const { pos, bodyYaw: yaw } = camAt(t);
  const seatK = ARR >= 0 ? 1 - smooth(ARR, ATL.aOutA, ATL.aStand - 0.1) : smooth(t, LTL.seatA, LTL.seatB);
  const bodyYaw = lerp(yaw, 180 + 0.3 * (yaw - 180), seatK);
  const by = deg(bodyYaw);
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(0, by + Math.PI, 0);
  // C22: chồm người qua ô cửa kính — cúi vào khe cửa đã mở — thân nghiêng 20° quanh mắt, dịch tới 8 cm
  const kLean = ARR >= C22_T ? nbLean(ARR - C22_T) : 0;
  if (kLean > 0) {
    const rB = new THREE.Vector3(Math.cos(by), 0, -Math.sin(by)), fB = new THREE.Vector3(-Math.sin(by), 0, -Math.cos(by));
    g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(rB, deg(-20) * kLean));
    g.position.add(fB.multiplyScalar(0.08 * kLean));
  }
  r.position.set(-eyeMid.x, -eyeMid.y, -eyeMid.z - 0.07 + 0.01 * seatK);
  for (const [b, q] of rest) b.quaternion.copy(q);
  for (const hb of bones["Head"] ?? []) hb.scale.setScalar(0.001);
  for (const nb of bones["Neck"] ?? []) nb.scale.setScalar(0.4);
  g.updateMatrixWorld(true);
  const fwdB = new THREE.Vector3(-Math.sin(by), 0, -Math.cos(by)), rightB = new THREE.Vector3(Math.cos(by), 0, -Math.sin(by));
  const up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
  // chân: ngồi (đùi chĩa ra trước) trộn dần từ tư thế đứng
  if (seatK > 0) for (const side of ["Left", "Right"]) {
    const upL = primary[side + "UpLeg"], leg = primary[side + "Leg"], foot = primary[side + "Foot"];
    if (!upL || !leg || !foot) continue;
    const blend = (b: THREE.Bone, f: () => void) => { const q0 = b.quaternion.clone(); f(); b.quaternion.copy(q0.slerp(b.quaternion.clone(), seatK)); b.updateWorldMatrix(false, true); };
    const hip = wpos(upL);
    const knee = hip.clone().add(rightB.clone().multiplyScalar(side === "Left" ? -0.04 : 0.06)).add(up.clone().multiplyScalar(0.02)).add(fwdB.clone().multiplyScalar(0.44));
    blend(upL, () => aim(upL, leg, knee));
    blend(leg, () => aim(leg, foot, wpos(leg).add(down.clone().multiplyScalar(0.42)).add(fwdB.clone().multiplyScalar(0.12))));
  }
  g.updateMatrixWorld(true);
  const cam = camera as THREE.PerspectiveCamera;
  const camRel = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(cam.matrixWorld);
  const camDir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(cam.matrixWorld);
  const nrm = (v: THREE.Vector3) => v.clone().normalize();
  const mix = (a: THREE.Vector3, b: THREE.Vector3, k: number) => nrm(a.clone().lerp(b, k));
  const P = new THREE.Vector3(...pos);
  // tư thế nghỉ: đứng → tay buông dọc hông (ngoài khung); ngồi → đặt trên đùi
  const restPt = (s: number) => P.clone().add(rightB.clone().multiplyScalar(s * lerp(0.24, 0.2, seatK))).add(down.clone().multiplyScalar(lerp(0.85, 0.5, seatK))).add(fwdB.clone().multiplyScalar(lerp(0.02, 0.32, seatK)));
  const restF = (s: number) => mix(down.clone().add(fwdB.clone().multiplyScalar(0.15)), fwdB.clone().add(down.clone().multiplyScalar(0.4)).add(rightB.clone().multiplyScalar(-0.2 * s)), seatK);
  const restN = (s: number) => mix(rightB.clone().multiplyScalar(-s), down, seatK);
  // micro radio kẹp ngực trái (cùng vị trí tương đối như Drive.tsx: trái 13 cm, dưới mắt 20 cm, trước 10 cm)
  const micP = P.clone().add(rightB.clone().multiplyScalar(-0.13)).add(down.clone().multiplyScalar(0.2)).add(fwdB.clone().multiplyScalar(0.1));
  mref.p.copy(micP);
  mref.q.setFromAxisAngle(up, by).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(-55), deg(25), 0)));
  // hệ trục thật của bàn tay sau khi giải: cổ tay, hướng ngón, pháp tuyến lòng bàn tay (hướng ra khỏi lòng bàn tay)
  const axes = (A: Arm) => {
    const w = wpos(A.hand), f = nrm(wpos(A.mid).sub(w));
    let n = A.palmLocal.clone().applyQuaternion(A.hand.getWorldQuaternion(new THREE.Quaternion()));
    n = nrm(n.sub(f.clone().multiplyScalar(n.dot(f))));
    return { w, f, n };
  };
  // điểm tham chiếu trên bàn tay: lòng bàn tay / tâm vòng ngón khi nắm thanh (như ống nghe: 12 cm dọc ngón, 2,8 cm theo pháp tuyến) / điểm kẹp ngón cái–trỏ
  const REF = {
    palm: (A: Arm) => wpos(A.hand).lerp(wpos(A.mid), 0.75),
    loop: (A: Arm) => REF.palm(A).add(wpos(A.fingers[1][2])).multiplyScalar(0.5), // giữa lòng bàn tay và đầu ngón giữa đã gập = tâm vòng ôm
    pinch: (A: Arm) => wpos(A.fingers[0][2]).add(wpos(A.thumb[2])).multiplyScalar(0.5),
  };
  type RefKind = keyof typeof REF;
  const OFF: Record<RefKind, (f: THREE.Vector3, n: THREE.Vector3) => THREE.Vector3> = {
    palm: (f) => f.clone().multiplyScalar(0.075),
    loop: (f, n) => f.clone().multiplyScalar(0.085).add(n.clone().multiplyScalar(0.025)),
    pinch: (f, n) => f.clone().multiplyScalar(0.1).add(n.clone().multiplyScalar(0.02)),
  };
  // Pose: điểm đích (theo loại tham chiếu), hướng ngón f, pháp tuyến lòng bàn tay n, độ nắm, ngón cái, độ gập từng ngón
  type Pose = { w: THREE.Vector3; ref: RefKind; f: THREE.Vector3; n: THREE.Vector3; g: number; th: number; per?: number[]; fix: number };
  const wristOf = (p: Pose) => p.w.clone().sub(OFF[p.ref](p.f, p.n));
  const blendPose = (a: Pose, b: Pose, k: number): Pose => {
    const wA = wristOf(a), wB = wristOf(b);
    const f = mix(a.f, b.f, k), n = mix(a.n, b.n, k);
    const ref = k > 0.5 ? b.ref : a.ref;
    const w = wA.lerp(wB, k).add(OFF[ref](f, n));
    const per = a.per || b.per ? (a.per ?? [1, 1, 1, 1]).map((v, i) => lerp(v, (b.per ?? [1, 1, 1, 1])[i], k)) : undefined;
    return { w, ref, f, n, g: lerp(a.g, b.g, k), th: lerp(a.th, b.th, k), per, fix: k > 0.5 ? b.fix * (2 * k - 1) : a.fix * (1 - 2 * k) };
  };
  const lift = (p: Pose, k: number) => ({ ...p, w: p.w.clone().add(up.clone().multiplyScalar(0.07 * Math.sin(Math.PI * k))) });
  // giải tay: đích cổ tay từ điểm tham chiếu, rồi hiệu chỉnh 3 lần cho điểm tham chiếu thật trùng đích (fix = trọng số hiệu chỉnh)
  const place = (A: Arm, p: Pose, pole: THREE.Vector3, sign: number, wrist = 0.35) => {
    let tgt = wristOf(p);
    const fb = [...A.fingers.flat(), ...A.thumb];
    for (let i = 0; i < 4; i++) {
      solveArm(A, tgt, pole, p.f, p.n, wrist);
      for (const b of fb) b.quaternion.copy(rest.get(b)!); // grip cộng dồn góc → về tư thế nghỉ trước mỗi lần
      grip(A, p.g, p.th, sign, p.per ?? [1, 1, 1, 1]);
      g.updateMatrixWorld(true);
      if (p.fix <= 0) break;
      tgt = tgt.add(p.w.clone().sub(REF[p.ref](A)).multiplyScalar(0.8 * p.fix));
    }
  };
  // nắm một thanh có trục "axis": ngón chĩa theo hướng cẳng tay (cổ tay thẳng), vuông góc với thanh; lòng bàn tay quay về phía "palmSide"
  // tâm bộ đàm so với lòng bàn tay: [dọc ngón, theo pháp tuyến, dọc trục bộ đàm]; độ nắm
  const MIC_OFF = MIC_OFF_P, MIC_G = MIC_G_P;
  const barGrip = (A: Arm, B: THREE.Vector3, axis: THREE.Vector3, palmSide: THREE.Vector3, gAmt: number): Pose => {
    const S = wpos(A.arm);
    let f = B.clone().sub(S); f = nrm(f.sub(axis.clone().multiplyScalar(f.dot(axis))));
    let n = nrm(axis.clone().cross(f));
    if (n.dot(palmSide) < 0) n.negate();
    return { w: B.clone(), ref: "loop", f, n, g: gAmt, th: 0.5 * gAmt, per: [1, 1.02, 1.05, 1.1], fix: 1 };
  };

  // kiểm tra va chạm (chỉ khi xchk): bắn tia dọc từng đốt tay, đèn pin, cuốn sổ, thân → in chỗ cắt vào thân xe / nội thất (toạ độ cục bộ xe)
  const xchk = (ta: number, fc: THREE.Vector3, fax: THREE.Vector3) => {
    const objs = ["TRUCK_BODY", "TRUCK_INT", "TRUCK_DOOR"].map((nm) => scene.getObjectByName(nm)).filter(Boolean) as THREE.Object3D[];
    const inv = sceneM(ta).invert(), o0 = CL(0, 0, 0), ex = CD(1, 0, 0), ey = CD(0, 1, 0), ez = CD(0, 0, 1);
    const loc = (v: THREE.Vector3) => { const d = v.clone().applyMatrix4(inv).sub(o0); return [d.dot(ex), d.dot(ey), d.dot(ez)].map((x) => x.toFixed(2)).join(","); };
    const rc = new THREE.Raycaster(), out: string[] = [];
    const seg = (nm: string, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
      const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return; d.normalize();
      const u = nrm(Math.abs(d.y) < 0.9 ? d.clone().cross(up) : d.clone().cross(new THREE.Vector3(1, 0, 0))), v = d.clone().cross(u);
      for (const o of [new THREE.Vector3(), u.clone().multiplyScalar(r), u.clone().multiplyScalar(-r), v.clone().multiplyScalar(r), v.clone().multiplyScalar(-r)]) {
        rc.set(a.clone().add(o), d); rc.near = 0; rc.far = len;
        const h = rc.intersectObjects(objs, true)[0];
        if (h) { const mt = ([] as THREE.Material[]).concat((h.object as THREE.Mesh).material)[h.face?.materialIndex ?? 0] as THREE.MeshStandardMaterial; out.push(`${nm}>${h.object.name || h.object.type}[${mt?.name}:${mt?.transparent ? 'T' : ''}${mt?.opacity?.toFixed(2)}]@${loc(h.point)}`); return; }
      }
    };
    const tip = (bs: THREE.Bone[]) => { const a = wpos(bs[bs.length - 2]), b = wpos(bs[bs.length - 1]); return b.clone().add(b.clone().sub(a).multiplyScalar(0.8)); };
    for (const [nm, A] of [["L", L], ["R", R]] as [string, Arm][]) {
      seg(nm + "up", wpos(A.arm), wpos(A.fore), 0.045); seg(nm + "fo", wpos(A.fore), wpos(A.hand), 0.035); seg(nm + "hd", wpos(A.hand), wpos(A.mid), 0.025);
      [...A.fingers, A.thumb].forEach((ch, i) => { const pts = [...ch.map(wpos), tip(ch)]; for (let j = 0; j + 1 < pts.length; j++) seg(nm + "f" + i, pts[j], pts[j + 1], 0.008); });
    }
    seg("FL", fc.clone().sub(fax.clone().multiplyScalar(0.15)), fc.clone().add(fax.clone().multiplyScalar(0.165)), 0.022);
    if (ta >= C22_T) {
      const w = -NB_W * NBREF.open, P = [[w, -NB_H / 2], [NB_W, -NB_H / 2], [NB_W, NB_H / 2], [w, NB_H / 2]].map(([x, y]) => new THREE.Vector3(x, y, -NB_T / 2).applyMatrix4(NBREF.m));
      for (let i = 0; i < 4; i++) seg("NB", P[i], P[(i + 1) % 4], 0.004);
      seg("NBd", P[0], P[2], 0.004); seg("NBd", P[1], P[3], 0.004);
    }
    const sp = ["Hips", "Spine", "Spine1", "Spine2", "Neck"].map((k) => primary[k]).filter(Boolean).map(wpos);
    for (let i = 0; i + 1 < sp.length; i++) seg("body", sp[i], sp[i + 1], 0.11);
    console.log(`XCHK ${(ta - (ta >= C22_T ? C22_T : C20_T)).toFixed(2)}${ta >= C22_T ? "b" : "a"} ` + (out.join(" ") || "ok") + ` | Lpalm ${loc(REF.palm(L))} Rloop ${loc(REF.loop(R))} elbL ${loc(wpos(L.fore))} elbR ${loc(wpos(R.fore))}`);
  };
  fref.on = false; fref.i = 0;
  if (ARR >= 0) {
    const ta = ARR, A = ATL;
    // ---- TAY PHẢI: vô lăng → cần số (đẩy lên P) → rút đèn pin ở thắt lưng phải → cầm đèn trên đùi → đứng: cầm thấp trước người → hạ ra ngoài khung
    let pR: Pose = { w: restPt(1), ref: "palm", f: restF(1), n: restN(1), g: 0.8, th: 0.35, fix: 0 };
    const kS = smooth(ta, A.aGearA - 0.12, A.aGearA + 0.15) * (1 - smooth(ta, A.aGearB + 0.02, A.aBeltA + 0.1));
    if (kS > 0) {
      const kn = shifterKnob(1 - smooth(ta, A.aGearA + 0.2, A.aGearB));
      const kW = new THREE.Vector3(...cabToW([kn.p.x, kn.p.y, kn.p.z])), axW = cabDirW(kn.axis);
      pR = lift(blendPose(pR, barGrip(R, kW, axW, nrm(down.clone().add(fwdB.clone().multiplyScalar(-0.3))), 0.8), kS), ta < A.aGearA + 0.15 ? kS * 0.6 : 0);
    }
    // bao đèn pin ở thắt lưng phải (ngồi: cạnh hông, ngoài khung hình)
    const beltC = P.clone().add(rightB.clone().multiplyScalar(0.25)).add(down.clone().multiplyScalar(0.58)).add(fwdB.clone().multiplyScalar(0.12));
    const flAxisSeat = nrm(fwdB.clone().add(down.clone().multiplyScalar(0.25)).add(rightB.clone().multiplyScalar(-0.1)));
    const kB = smooth(ta, A.aBeltA - 0.12, A.aBeltA + 0.12) * (1 - smooth(ta, A.aBeltB, A.aFlashUp));
    if (kB > 0) pR = blendPose(pR, barGrip(R, beltC, nrm(down.clone().add(fwdB.clone().multiplyScalar(0.3))), rightB.clone().multiplyScalar(-1), 0.85), kB);
    // cầm đèn: ngồi (trên đùi phải, đèn chĩa ra trước) → đứng (thấp trước bụng, chếch phải) → cuối: dưới tầm mắt 35 cm, lệch phải 15 cm (= đèn pin của C15)
    const stand = smooth(ta, A.aOutA + 0.3, A.aStand);
    const holdSeat = P.clone().add(rightB.clone().multiplyScalar(0.15)).add(down.clone().multiplyScalar(0.44)).add(fwdB.clone().multiplyScalar(0.3));
    const holdStand = P.clone().add(rightB.clone().multiplyScalar(0.2)).add(down.clone().multiplyScalar(0.5)).add(fwdB.clone().multiplyScalar(0.3));
    const low = smooth(ta, ARR_END - 0.65, ARR_END - 0.05);
    const holdEnd = P.clone().add(rightB.clone().multiplyScalar(0.16)).add(down.clone().multiplyScalar(0.36)).add(fwdB.clone().multiplyScalar(0.12));
    const cHold = holdSeat.clone().lerp(holdStand, stand).lerp(holdEnd, low);
    const camFwd = camDir(0, 0, -1);
    const aimEnd = nrm(new THREE.Vector3(camFwd.x, 0, camFwd.z).add(down.clone().multiplyScalar(0.25)));
    const aHold = mix(mix(flAxisSeat, nrm(fwdB.clone().add(down.clone().multiplyScalar(0.3))), stand), aimEnd, low);
    // C20–C25 (sửa 29.11): đèn pin nắm kiểu nắm trụ (4 ngón ôm thân, ngón cái dọc thân, đầu đèn phía ngón cái), luôn ở NGOÀI cửa hoặc trên bậu cửa
    // chiều ngón cái của tay phải (đo ở tư thế nghỉ): trục đèn = sR·(f × n)
    const sR = (() => { const { w, f, n } = axes(R); return wpos(R.thumb[0]).sub(w).dot(f.clone().cross(n)) >= 0 ? 1 : -1; })();
    const kCab = ta >= C20_T ? smooth(ta - C20_T, 2.6, 3.4) : 0;
    let tR: THREE.Vector3 | null = null; // điểm đèn rọi tới (hệ Lot)
    if (kCab > 0) {
      // C21: cúi bên cửa kính, giơ đèn ngoài cửa, cao hơn bậu 19 cm, rọi vào ghế phụ
      cHold.lerp(toLot(CL(-0.97, 1.19, 0.42), ta), kCab);
      tR = toLot(CL(-0.4, 0.64, 0.12), ta);
    }
    if (ta >= C22_T) {
      // C22: rời bậu cửa → cầm đèn thấp trước người, chếch phải (theo người lùi, bước vào khe cửa, cúi); rọi theo chỗ mắt nhìn (tay nắm → mép cửa → ghế → sổ)
      const tl = ta - C22_T;
      const body = P.clone().add(camDir(0.34, -0.42, -1).multiplyScalar(0.45));
      cHold.copy(toLot(CL(-0.97, 1.19, 0.42), ta).lerp(body, smooth(tl, 0.2, 0.8)));
      cHold.lerp(P.clone().add(camDir(0.5, -1.6, -1).multiplyScalar(0.4)), smooth(tl, DT.out[0], DT.out[1])); // đọc sổ: đèn hạ dưới mép phải khung hình, không che trang
      tR = toLot(nbLook(tl), ta);
    }
    if (ta >= C26_T) {
      // C26: quay sang Cole → đèn hạ thấp trước bụng, chếch phải, rọi ngang hông Cole (mặt anh ta vẫn trong tối, túi áo sáng tự nó)
      const tl = ta - C26_T, k = smooth(tl, PH.turn[0], PH.turn[1]);
      cHold.lerp(P.clone().add(camDir(0.42, -0.95, -1).normalize().multiplyScalar(0.45)), k);
      const { C, U } = phFrame();
      tR = tR!.clone().lerp(toLot(C.clone().add(U.clone().multiplyScalar(0.2)), ta), k); // rọi xuống ủng Cole, mặt trong tối
      if (ta >= C29_T) { // C29–C35: đèn pin là công cụ chính: rọi theo muAim, tay đưa ra trước hơn một chút
        const tl2 = ta - C29_T, kk = smooth(tl2, 0, 0.5);
        cHold.lerp(P.clone().add(camDir(0.38, -0.75, -1).normalize().multiplyScalar(0.5)), kk);
        tR = tR.clone().lerp(toLot(ta < C36_T ? muAim(tl2) : ta < C41_T ? taAim(ta - C36_T) : taAim(TA.dur).lerp(raColeAt(ta - C41_T).add(new THREE.Vector3(0, 0.55, 0)), smooth(ta - C41_T, 0, 1.0)), ta), kk);
        if (ta >= C36_T) {
          const t3 = ta - C36_T;
          cHold.lerp(P.clone().add(camDir(0.55, -1.05, -1).normalize().multiplyScalar(0.45)), smooth(t3, 0, 0.6)); // thấp hơn: không che ô cửa sổ
          // soi tấm bạt: giơ đèn qua bậu cửa sổ sau (cao hơn bậu ~20 cm, như C21) để chùm sáng rọi được xuống ghế sau; bị chộp tay thì hạ xuống
          cHold.lerp(toLot(CL(-1.0, 1.22, -0.55), ta), smooth(t3, TA.tarp[0], TA.tarp[1]) * (1 - smooth(t3, TA.grab, TA.grab + 0.5)));
        }
      }
    }
    if (tR) aHold.copy(mix(aHold, nrm(tR.clone().sub(cHold)), kCab));
    const kH = smooth(ta, A.aBeltB, A.aFlashUp);
    const flashPose = (Cc: THREE.Vector3, ax: THREE.Vector3): Pose => {
      const S = wpos(R.arm);
      let f = Cc.clone().sub(S); f = nrm(f.sub(ax.clone().multiplyScalar(f.dot(ax))));
      const n = nrm(ax.clone().cross(f).multiplyScalar(sR));
      return { w: Cc.clone().sub(ax.clone().multiplyScalar(0.03)), ref: "loop", f, n, g: 0.92, th: 0.3, per: [1, 1.02, 1.05, 1.1], fix: 1 };
    };
    const kRig = ta >= C20_T ? smooth(ta - C20_T, 0, 0.6) : 0; // từ C20: đèn gắn cứng vào bàn tay phải
    if (kH > 0) {
      let hp = barGrip(R, cHold, aHold, rightB.clone().multiplyScalar(-1), 0.92);
      if (kRig > 0) hp = blendPose(hp, flashPose(cHold, aHold), kRig);
      pR = lift(blendPose(pR, hp, kH), ta < A.aFlashUp ? kH * 0.5 : 0);
    }
    // ---- TAY TRÁI: vô lăng → lẫy mở trong cửa (kéo) → lòng bàn tay đẩy ốp cửa → buông; đứng: nắm khung kính cửa kéo đóng → buông
    let pL: Pose = { w: restPt(-1), ref: "palm", f: restF(-1), n: restN(-1), g: 0.25, th: 0.1, fix: 0 };
    const rot = new THREE.Matrix4().extractRotation(doorMatrix(carDoorAngle(t)));
    const nOut = new THREE.Vector3(1, 0, 0).applyMatrix4(rot), along = new THREE.Vector3(0, 0, 1).applyMatrix4(rot);
    {
      const gAmt = lerp(0.45, 0.82, smooth(ta, A.aInnerB - 0.15, A.aInnerB));
      const h = barGrip(L, doorPtW(INNER_L, t), along, nrm(nOut.clone().add(up.clone().multiplyScalar(0.5))), gAmt);
      const k = smooth(ta, A.aInnerA - 0.05, A.aInnerB) * (1 - smooth(ta, A.aPull + 0.08, A.aCrackB));
      if (k > 0) pL = lift(blendPose(pL, h, k), ta < A.aInnerB ? k : 0);
    }
    {
      const push: Pose = { w: doorPtW([INNER_L[0] - 0.01, INNER_L[1] + 0.07, INNER_L[2] + 0.16], t), ref: "palm", f: nrm(along.clone().add(up.clone().multiplyScalar(0.5))), n: nOut.clone(), g: 0.2, th: 0.15, fix: 1 };
      const k = smooth(ta, A.aPull + 0.05, A.aCrackB + 0.05) * (1 - smooth(ta, A.aPushB - 0.02, A.aPushB + 0.3));
      if (k > 0) pL = blendPose(pL, push, k);
    }
    {
      const edge = doorPtW([0.9, 0.99, DOOR.z0 + 0.14], t); // mép trên tấm cửa (chân kính), gần mép sau: nắm như nắm thanh, kéo về phía mình
      const h = barGrip(L, edge, along.clone(), down.clone(), 0.8);
      const k = smooth(ta, A.aGrabA - 0.1, A.aShutA) * (1 - smooth(ta, A.aRel, A.aRel + 0.25));
      if (k > 0) pL = lift(blendPose(pL, h, k), ta < A.aShutA ? k * 0.5 : 0);
    }
    // C22–C25 (sửa 29.11): mở cửa phụ (tay nắm) → với qua khe cửa (nbHandPlan) → nhón mép sổ → nhấc lên → ra ngoài → chỉnh tay đỡ sau lưng sổ
    if (ta >= C22_T) {
      // tay nắm ngoài cửa phụ: ngón luồn dưới nắp tay nắm, kéo bật chốt, kéo cửa theo cung bản lề tới ~50° rồi buông
      const tl = ta - C22_T, a = nbDoorAng(tl);
      const hW = toLot(doorPt(PASS_HANDLE, a), ta), along = dirLot(doorDir([0, 0, 1], a), ta), outD = dirLot(doorDir([-1, 0, 0], a), ta);
      const h = barGrip(L, hW, along, nrm(up.clone().add(outD.clone().multiplyScalar(-0.6))), lerp(0.45, 0.82, smooth(tl, DT.hand[1] - 0.1, DT.latch)));
      const kA = smooth(tl, DT.hand[0], DT.hand[1]) * (1 - smooth(tl, DT.rel[0], DT.rel[1]));
      if (kA > 0) pL = lift(blendPose(pL, h, kA), tl < DT.hand[1] ? kA : 0);
    }
    if (ta >= C22_T) {
      const pl = nbHandPlan(ta - C22_T);
      const hand: Pose = { w: toLot(pl.p, ta), ref: "palm", f: dirLot(pl.f, ta), n: dirLot(pl.n, ta), g: pl.g, th: pl.th, fix: 1 };
      pL = blendPose(pL, hand, pl.w);
    }
    if (ta >= C26_T) {
      // C26: hạ cuốn sổ (vẫn mở, kẹp trong tay trái) xuống cạnh đùi trái, ra ngoài khung hình
      const k = smooth(ta - C26_T, 0.1, 0.95);
      const low: Pose = { w: P.clone().add(rightB.clone().multiplyScalar(-0.24)).add(down.clone().multiplyScalar(0.78)).add(fwdB.clone().multiplyScalar(0.12)), ref: "palm", f: nrm(down.clone().add(fwdB.clone().multiplyScalar(0.35))), n: rightB.clone(), g: 0.0, th: 0.35, fix: 1 };
      pL = blendPose(pL, low, k);
      // sổ đã cất vào túi áo (ngoài khung): tay trái buông tự nhiên cạnh hông
      pL = blendPose(pL, { w: restPt(-1), ref: "palm", f: restF(-1), n: restN(-1), g: 0.25, th: 0.1, fix: 0 }, smooth(ta - C26_T, 1.25, 1.9));
    }
    if (ta >= C36_T) {
      // C37: tay trái vươn qua bậu cửa sổ sau tới mép bạt → bị Cole chộp cổ tay, kéo xuống giữa hai người (ngón co lại vì bất ngờ)
      const tl = ta - C36_T, f = dirLot(taPalmF(tl), ta);
      const reach: Pose = { w: toLot(taPalm(tl), ta), ref: "palm", f, n: dirLot(CD(0, -1, 0.15), ta), g: lerp(0.15, 0.55, smooth(tl, TA.grab, TA.grab + 0.2)), th: 0.2, fix: 1 };
      pL = blendPose(pL, reach, smooth(tl, TA.reach[0] - 0.3, TA.reach[0] + 0.1));
    }
    if (ta >= C41_T) pL = blendPose(pL, { w: restPt(-1), ref: "palm", f: restF(-1), n: restN(-1), g: 0.25, th: 0.1, fix: 0 }, smooth(ta - C41_T, 0.4, 1.2)); // Cole buông: tay trái rút về
    const poleL = down.clone().multiplyScalar(0.35).add(rightB.clone().multiplyScalar(-1.0)).add(fwdB.clone().multiplyScalar(-0.35));
    const poleR = down.clone().multiplyScalar(0.35).add(rightB.clone().multiplyScalar(1.0)).add(fwdB.clone().multiplyScalar(-0.35));
    // cúi vào khe cửa: khuỷu tay hơi lên, không chĩa xuống sàn xe
    const kP = kLean;
    if (kP > 0) {
      // ô kính trước chỉ rộng từ cột B (z≈0) đến thanh chia (z≈0,52): khuỷu lên trên, chỉ dạt ngang ít
      poleL.lerp(up.clone().multiplyScalar(0.8).add(rightB.clone().multiplyScalar(-0.3)).add(fwdB.clone().multiplyScalar(0.2)), kP);
      poleR.lerp(up.clone().multiplyScalar(0.8).add(rightB.clone().multiplyScalar(0.25)).add(fwdB.clone().multiplyScalar(0.2)), kP);
    }
    place(L, pL, poleL, 1);
    place(R, pR, poleR, 1);
    // hai tay trên vô lăng (lời giải của Drive.tsx → khung đầu = khung cuối C14); rời vô lăng theo từng tay
    const wL = 1 - smooth(ta, A.aInnerA - 0.1, A.aInnerA + 0.2), wR = 1 - smooth(ta, A.aGearA - 0.05, A.aGearA + 0.18);
    if (wL > 0 || wR > 0) {
      const bonesOf = (X: Arm) => [X.arm, X.fore, X.hand, ...X.fingers.flat(), ...X.thumb];
      const bl = bonesOf(L), br = bonesOf(R);
      const qL = bl.map((b) => b.quaternion.clone()), qR = br.map((b) => b.quaternion.clone());
      for (const b of [...L.fingers.flat(), ...L.thumb, ...R.fingers.flat(), ...R.thumb]) b.quaternion.copy(rest.get(b)!);
      g.updateMatrixWorld(true);
      wheelHandsSolve(rig, CAB_W, arrSteer(ta), 0, ARR_T0 + ta);
      bl.forEach((b, i) => b.quaternion.copy(qL[i].slerp(b.quaternion.clone(), wL)));
      br.forEach((b, i) => b.quaternion.copy(qR[i].slerp(b.quaternion.clone(), wR)));
      g.updateMatrixWorld(true);
    }
    syncDup();
    g.updateMatrixWorld(true);
    kref.on = false;
    // đèn pin trong tay phải: thân nằm trong vòng ngón, đầu đèn về phía ngón cái
    if (ta >= A.aBeltB - 0.02) {
      // trục đèn = trục đích của tư thế cầm (bao thắt lưng → trên đùi → trước người), tâm ở vòng ngón thật của bàn tay
      const beltAx = nrm(down.clone().add(fwdB.clone().multiplyScalar(0.3)));
      const ax = mix(beltAx.clone().negate(), aHold, smooth(ta, A.aBeltB, A.aFlashUp)); // rút lên: đầu đèn hướng lên rồi xoay ra trước
      const { f, n: nR } = axes(R);
      let c = REF.loop(R).add(ax.clone().multiplyScalar(0.03));
      if (kRig > 0) { // gắn cứng vào bàn tay phải: trục đèn = sR·(f × n) của bàn tay thật, tâm ở vòng ngón thật
        const axR = nrm(f.clone().cross(nR).multiplyScalar(sR));
        c = c.lerp(REF.loop(R).add(axR.clone().multiplyScalar(0.03)), kRig);
        ax.copy(mix(ax, axR, kRig));
      }
      const xA = nrm(f.clone().cross(ax)), yA = ax.clone().cross(xA);
      fref.m.compose(c, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, ax)), new THREE.Vector3(1, 1, 1)); // +z cục bộ = hướng chiếu
      fref.on = true;
      // tia đèn: từ đầu đèn theo trục; 0,6 s cuối trùng dần với đèn pin của C15 (Scene.tsx HandFlash: dưới mắt 35 cm, phải 15 cm, chiếu vào điểm nhìn cách 7 m)
      const head = c.clone().add(ax.clone().multiplyScalar(0.16));
      const cam = camAt(t);
      // Cole bí ẩn (29.11): quay lại thấy Cole thì đèn pin hạ xuống rọi ngang hông → mặt anh ta chìm trong tối, chỉ còn viền đèn pha xe tôi phía sau
      const drop = ta >= C17_T ? 18 * smooth(ta - C17_T, 1.0, 1.6) * (1 - smooth(ta - C20_T, 0, 0.8)) : 0;
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(deg(cam.pitch - 4 - drop), deg(cam.yaw), 0, "YXZ"));
      const hp = new THREE.Vector3(cam.pos[0], cam.pos[1] - 0.35, cam.pos[2]).add(new THREE.Vector3(0.15, 0, 0).applyEuler(new THREE.Euler(0, deg(cam.yaw), 0)));
      const ht = new THREE.Vector3(...cam.pos).add(dir.multiplyScalar(7));
      fref.lp.copy(head).lerp(hp, low * (1 - kCab)); fref.lt.copy(head.clone().add(ax.clone().multiplyScalar(7))).lerp(ht, low * (1 - kCab));
      if (ta >= C22_T) fref.lt.lerp(toLot(nbLook(ta - C22_T), ta), smooth(ta - C22_T, DT.out[0], DT.out[1])); // chùm sáng luôn rọi dòng chữ đang đọc
      fref.i = ta < A.aFlashOn ? 0 : ta < ARR_END ? 14 : lerp(14, 30, smooth(ta - ARR_END, 1.8, 2.4)) * (ta >= C17_T ? lerp(1, 0.45, smooth(ta - C17_T, 0.9, 1.4)) * (1 - 0.25 * kCab) : 1); // cùng cường độ với C15; quay lại rọi Cole ở 1 m và soi cabin thì dịu đi
      if (ta >= C22_T) fref.i *= lerp(1, 0.3, smooth(ta - C22_T, DT.out[0], DT.out[1])); // đọc sổ: 30% cho chữ không lóa
      if (ta >= C26_T) { // C26: đèn theo tay, rọi hông Cole, sáng lại vừa phải (vẫn dịu hơn C17)
        const k = smooth(ta - C26_T, PH.turn[0], PH.turn[1]);
        fref.lt.lerp(head.clone().add(ax.clone().multiplyScalar(7)), k); fref.i *= lerp(1, 0.9, k);
        if (ta >= C29_T) fref.i *= lerp(1, 2.4, smooth(ta - C29_T, 0, 0.6)); // soi bùn: đèn sáng lại
        if (ta >= C41_T) fref.i *= lerp(1, 0.4, smooth(ta - C41_T, 0, 1.0)); // C41: đèn hạ xuống thắt lưng Cole, mặt hắn chìm trong tối
      }
      // cuốn sổ: nằm trên ghế đến lúc nắm, rồi gắn cứng vào bàn tay trái thật (trộn 0,12 s cho khỏi giật)
      if (ta >= C22_T) {
        const tl = ta - C22_T, pl = nbHandPlan(tl);
        const seat = sceneM(ta).multiply(nbSeatM());
        let M = seat;
        if (pl.attached) {
          const { f: fL, n: nL } = axes(L);
          const inHand = new THREE.Matrix4().makeBasis(fL, nL, fL.clone().cross(nL)).setPosition(REF.palm(L)).multiply(hFrame(pl.grip).invert());
          M = blendMat(seat, inHand, smooth(tl, NB_GRASP, NB_GRASP + 0.12));
        }
        NBREF.m.copy(M); Object.assign(NBREF, nbState(tl));
      }
      if (XCHK && ta >= C20_T) xchk(ta, c, ax);
    }
    return <primitive object={g} />;
  }
  // ===== TAY TRÁI
  let pL: Pose = { w: restPt(-1), ref: "palm", f: restF(-1), n: restN(-1), g: 0.25, th: 0.1, fix: 0 };
  // (1) thanh đẩy cửa thép: lòng bàn tay áp lên thanh, ngón vòng nhẹ qua mép trên
  {
    const a = exitAngle(t);
    const doorIn = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); // pháp tuyến mặt trong cánh cửa (về phía phòng)
    const along = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); // dọc cánh cửa, hướng về mép khoá
    const bar: Pose = { w: exitBarW(t).add(doorIn.clone().multiplyScalar(0.035)).add(up.clone().multiplyScalar(0.012)), f: nrm(doorIn.clone().multiplyScalar(-0.6).add(up.clone().multiplyScalar(0.35)).add(along.clone().multiplyScalar(0.4))), n: nrm(doorIn.clone().add(up.clone().multiplyScalar(-0.15))), g: 0.3, th: 0.2, ref: "palm", fix: 1 };
    const k = smooth(t, LTL.barA, LTL.barB) * (1 - smooth(t, LTL.barOff, LTL.barOff + 0.35));
    if (k > 0) pL = lift(blendPose(pL, bar, k), t < LTL.barB ? k : 0);
  }
  // (2) tay nắm ngoài cửa xe: 4 ngón luồn vào hốc sau thanh, ôm sát thanh từ dưới lên, ngón cái khép trên mặt thanh; kéo ra
  {
    const rot = new THREE.Matrix4().extractRotation(doorMatrix(carDoorAngle(t)));
    const nOut = new THREE.Vector3(1, 0, 0).applyMatrix4(rot), along = new THREE.Vector3(0, 0, 1).applyMatrix4(rot);
    const hW = doorPtW(HANDLE_L, t);
    const gAmt = lerp(0.45, 0.82, smooth(t, LTL.handleB - 0.12, LTL.pull));
    const h = barGrip(L, hW, along, nrm(up.clone().add(nOut.clone().multiplyScalar(-0.6))), gAmt);
    const k = smooth(t, LTL.handleA, LTL.handleB) * (1 - smooth(t, LTL.relA, LTL.relB)); // kéo theo cửa tới ~45° rồi buông
    if (k > 0) pL = lift(blendPose(pL, h, k), t < LTL.handleB ? k : 0);
  }
  // (3) thanh kéo phía trong: 4 ngón gập ôm khít quanh thanh, ngón cái khép lên mặt trên; cẳng tay kéo về phía người ngồi, cửa khép dần về 0
  {
    const rot = new THREE.Matrix4().extractRotation(doorMatrix(carDoorAngle(t)));
    const nOut = new THREE.Vector3(1, 0, 0).applyMatrix4(rot), along = new THREE.Vector3(0, 0, 1).applyMatrix4(rot);
    const iW = doorPtW(INNER_L, t);
    const gAmt = lerp(0.45, 0.82, smooth(t, LTL.innerB - 0.15, LTL.innerB));
    const h = barGrip(L, iW, along, nrm(nOut.clone().add(up.clone().multiplyScalar(0.5))), gAmt);
    const k = smooth(t, LTL.innerA, LTL.innerB) * (1 - smooth(t, LTL.slam + 0.1, LTL.slam + 0.45));
    if (k > 0) pL = lift(blendPose(pL, h, k), t < LTL.innerB ? k : 0);
  }
  // (4) cầm bộ đàm lên trước ngực khi trả lời Mari: thân dựng đứng (đầu trên chếch trước-trên), 4 ngón ôm mép phải/mặt sau,
  //     ngón cái tì cạnh trái (nút PTT), mặt loa + đèn xanh quay về người lái
  const holdK = smooth(t, LTL.pttA, LTL.pttB) * (1 - smooth(t, LTL.pttOff, LTL.pttOff + 0.4));
  const micAxis = nrm(up.clone().add(fwdB.clone().multiplyScalar(0.35)).add(rightB.clone().multiplyScalar(0.12)));
  const micHeld = P.clone().add(down.clone().multiplyScalar(0.18)).add(fwdB.clone().multiplyScalar(0.27)).add(rightB.clone().multiplyScalar(-0.16)); // lệch trái, tách khỏi vành vô-lăng
  if (holdK > 0) {
    const h = { ...barGrip(L, micHeld, micAxis, fwdB.clone().multiplyScalar(-1), MIC_G), th: MIC_TH_P, per: [0.95, 1.0, 1.05, 1.0] }; // nắm ôm: 4 ngón gập đều // ngón cái khép vào cạnh trái
    pL = lift(blendPose(pL, h, holdK), t < LTL.pttB ? holdK * 0.5 : 0);
  }
  // ===== TAY PHẢI: cầm chùm chìa khoá (từ C08) → giơ điều khiển bấm → hạ xuống → cắm chìa, vặn
  let pR: Pose = { w: restPt(1), ref: "palm", f: restF(1), n: restN(1), g: 0.8, th: 0.35, fix: 0 };
  let keysMode: "hand" | "ign" = "hand";
  {
    const fob: Pose = { w: camRel(0.07, -0.16, -0.38), f: camDir(-0.45, 0.25, -0.86).normalize(), n: camDir(-0.85, 0.35, 0.3).normalize(), g: 0.85, th: lerp(0.25, 0.55, Math.exp(-(((t - LTL.fobPress) / 0.06) ** 2))), ref: "palm", fix: 1 };
    const k = smooth(t, LTL.fobA, LTL.fobB) * (1 - smooth(t, LTL.fobDown, LTL.fobDown + 0.4));
    if (k > 0) pR = lift(blendPose(pR, fob, k), t < LTL.fobB ? k * 0.5 : 0);
    // ổ khoá: kẹp đầu chìa giữa ngón cái và ngón trỏ, cổ tay xoay theo chìa
    const { c, n } = ignFrame();
    const cW = new THREE.Vector3(...cabToW([c.x, c.y, c.z])), nW = cabDirW(n);
    const ang = turnAngle(t);
    // mặt đầu chìa: pháp tuyến "sideW" (vuông góc trục ổ khoá) xoay theo góc vặn; ngón cái đặt mặt trái, đốt ngón trỏ mặt phải
    const sideW = cabDirW(new THREE.Vector3(1, 0, 0)).applyAxisAngle(nW, -ang);
    const headW = cW.clone().add(nW.clone().multiplyScalar(0.03));
    const upK = nrm(nW.clone().cross(sideW)); // dọc đầu chìa (trong mặt phẳng đầu chìa)
    const ig: Pose = { w: headW, ref: "pinch", f: nrm(nW.clone().multiplyScalar(-0.75).add(upK.clone().multiplyScalar(-0.45)).add(sideW.clone().multiplyScalar(0.2))), n: nrm(sideW.clone().multiplyScalar(-1).add(upK.clone().multiplyScalar(-0.25))), g: 0.75, th: 0.5, per: [0.65, 1.05, 1.65, 1.85], fix: 1 };
    const ki = smooth(t, LTL.keyA, LTL.keyIn) * (1 - smooth(t, LTL.crankB + 0.1, LTL.crankB + 0.4));
    if (ki > 0) pR = lift(blendPose(pR, ig, ki), t < LTL.keyIn ? ki : 0);
    if (t >= LTL.keyIn) keysMode = "ign";
  }
  // ===== cuối: hai tay lên vô lăng (10 giờ / 2 giờ)
  const wk = smooth(t, LTL.wheelA, LTL.wheelB), wkR = smooth(t, LTL.wheelA + 0.3, LTL.wheelB + 0.3);
  const wheelPose = (th: number, side: number): Pose => {
    const { n, u, v } = wheelAxes();
    const C = new THREE.Vector3(...WHEEL_C);
    const Pc = C.clone().add(u.clone().multiplyScalar(WHEEL_R * Math.sin(th))).add(v.clone().multiplyScalar(WHEEL_R * Math.cos(th)));
    const out = Pc.clone().sub(C).normalize();
    const tang = n.clone().cross(out).multiplyScalar(-side).normalize();
    const fDir = out.clone().multiplyScalar(-0.55).add(n.clone().multiplyScalar(-0.55)).add(tang.clone().multiplyScalar(0.35)).normalize();
    const palm = out.clone().multiplyScalar(-0.75).add(n.clone().multiplyScalar(-0.45)).normalize();
    const want = Pc.clone().add(out.clone().multiplyScalar(0.03)).add(n.clone().multiplyScalar(0.025));
    return { w: new THREE.Vector3(...cabToW([want.x, want.y, want.z])), ref: "palm", f: cabDirW(fDir), n: cabDirW(palm), g: 0.95, th: 0.45, fix: 1 };
  };
  const st = t > CTL.cStart ? cSteer(t) : 0; // C08c: hai tay xoay theo vành khi rẽ trái
  if (wk > 0) pL = lift(blendPose(pL, wheelPose(deg(-62) + st, -1), wk), wk);
  if (wkR > 0) pR = lift(blendPose(pR, wheelPose(deg(62) + st, 1), wkR), wkR);
  // C08c: tay phải rời vô lăng → nắm núm cần số trên trụ lái (lòng bàn tay úp lên núm) → kéo xuống D → về lại vô lăng
  const kS = smooth(t, CTL.cHandA, CTL.cHandB) * (1 - smooth(t, CTL.cBackA, CTL.cBackB));
  if (kS > 0) {
    const kn = shifterKnob(smooth(t, CTL.cGearA, CTL.cGearB));
    const kW = new THREE.Vector3(...cabToW([kn.p.x, kn.p.y, kn.p.z])), axW = cabDirW(kn.axis);
    const sh = barGrip(R, kW, axW, nrm(down.clone().add(fwdB.clone().multiplyScalar(-0.3))), 0.8);
    pR = lift(blendPose(pR, sh, kS), t < CTL.cHandB ? kS * 0.6 : (t > CTL.cBackA ? kS * 0.6 : 0));
  }

  // khuỷu tay ra ngoài + lùi sau (không thả thấp dưới bàn tay → bàn tay khỏi dựng ngón lên trời)
  const poleL = down.clone().multiplyScalar(0.35).add(rightB.clone().multiplyScalar(-1.0)).add(fwdB.clone().multiplyScalar(-0.35));
  const poleR = down.clone().multiplyScalar(0.35).add(rightB.clone().multiplyScalar(1.0)).add(fwdB.clone().multiplyScalar(-0.35));
  place(L, pL, poleL, 1);
  place(R, pR, poleR, 1);
  // 0,7 s cuối C08c: chuyển dần sang đúng lời giải tay của C09 (Drive.tsx) → khung cuối = khung đầu C09
  const wH = smooth(t, CTL.cEnd - 0.7, CTL.cEnd - 0.05);
  if (wH > 0) {
    const bonesOf = (A: Arm) => [A.arm, A.fore, A.hand, ...A.fingers.flat(), ...A.thumb];
    const all = [...bonesOf(L), ...bonesOf(R)];
    const qLot = all.map((b) => b.quaternion.clone());
    for (const b of [...L.fingers.flat(), ...L.thumb, ...R.fingers.flat(), ...R.thumb]) b.quaternion.copy(rest.get(b)!);
    g.updateMatrixWorld(true);
    wheelHandsSolve(rig, CAB_W, cSteer(t), 0, t - CTL.cEnd);
    all.forEach((b, i) => b.quaternion.copy(qLot[i].slerp(b.quaternion.clone(), wH)));
    g.updateMatrixWorld(true);
  }
  syncDup();
  g.updateMatrixWorld(true);
  // chùm chìa trong tay phải: điều khiển nằm trong lòng bàn tay, ngón cái trên nút
  kref.on = keysMode === "hand";
  if (kref.on) {
    const hw = wpos(R.hand), fA = nrm(wpos(R.mid).sub(hw));
    let nA = R.palmLocal.clone().applyQuaternion(R.hand.getWorldQuaternion(new THREE.Quaternion()));
    nA = nrm(nA.sub(fA.clone().multiplyScalar(nA.dot(fA))));
    const side = nA.clone().cross(fA);
    // hệ chìa: -z = lưỡi chìa (hướng ngón tay), +y = mặt nút (ngược lòng bàn tay → hướng ngón cái)
    const basis = new THREE.Matrix4().makeBasis(side, nA.clone().multiplyScalar(-1), fA.clone().multiplyScalar(-1));
    const pc = REF.palm(R).add(nA.clone().multiplyScalar(0.02)); // điều khiển nằm giữa lòng bàn tay (tâm điều khiển ở z +0.075 của gốc chìa)
    kref.m.compose(pc.add(fA.clone().multiplyScalar(0.075)), new THREE.Quaternion().setFromRotationMatrix(basis), new THREE.Vector3(1, 1, 1));
  }
  // bộ đàm: từ chỗ kẹp ngực → nằm trong lòng bàn tay trái (tâm lùi vào giữa lòng bàn tay và khớp ngón)
  if (holdK > 0) {
    const { f: fL, n: nL } = axes(L);
    let yM = nrm(nL.clone().cross(fL)); if (yM.dot(micAxis) < 0) yM.negate();
    const toEye = P.clone().sub(REF.palm(L)).normalize().lerp(nL, 0.35);
    const zM = nrm(toEye.sub(yM.clone().multiplyScalar(toEye.dot(yM)))); // mặt loa + đèn xanh quay về mắt người lái
    const xM = yM.clone().cross(zM);
    const cM = REF.palm(L).add(fL.clone().multiplyScalar(MIC_OFF[0])).add(nL.clone().multiplyScalar(MIC_OFF[1])).add(yM.clone().multiplyScalar(MIC_OFF[2]));
    const qH = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xM, yM, zM));
    const kk = smooth(holdK, 0, 0.6);
    mref.p.lerp(cM, kk);
    mref.q.slerp(qH, kk);
  }
  return <primitive object={g} />;
};

// ---------------------------------------------------------------- bãi đỗ: tường ngoài, thềm, mặt nhựa ướt, đèn, hàng rào, rừng
const useLotTex = () => useMemo(() => ({
  block: canvasTex(512, 512, (c) => {
    c.fillStyle = "#6f6a60"; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 128) {
      const o = (y / 64) % 2 ? 64 : 0; c.fillStyle = `rgba(0,0,0,${0.05 + rnd(x + y) * 0.08})`; c.fillRect(x + o + 3, y + 3, 122, 58);
    }
    c.strokeStyle = "rgba(30,28,24,.5)"; c.lineWidth = 4;
    for (let y = 0; y <= 512; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
    for (let y = 0; y < 512; y += 64) for (let x = 0; x <= 512; x += 128) { const o = (y / 64) % 2 ? 64 : 0; c.beginPath(); c.moveTo(x + o, y); c.lineTo(x + o, y + 64); c.stroke(); }
    for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(20,24,26,.12)"; c.fillRect(rnd(i) * 512, 0, 3 + rnd(i + 5) * 6, 512); } // vệt nước mưa chảy dọc tường
  }),
  asphalt: canvasTex(1024, 1024, (c) => {
    c.fillStyle = "#1b1c1e"; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 14000; i++) { const v = 20 + rnd(i) * 40; c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(rnd(i + 1) * 1024, rnd(i + 2) * 1024, 2, 2); }
    for (let i = 0; i < 9; i++) { c.fillStyle = "rgba(5,7,9,.55)"; c.beginPath(); c.ellipse(rnd(i + 50) * 1024, rnd(i + 60) * 1024, 40 + rnd(i + 70) * 90, 20 + rnd(i + 80) * 40, rnd(i) * 3, 0, 7); c.fill(); }
  }),
  concrete: canvasTex(256, 256, (c) => { c.fillStyle = "#77736b"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { const v = 90 + rnd(i) * 40; c.fillStyle = `rgba(${v},${v - 3},${v - 8},.5)`; c.fillRect(rnd(i + 1) * 256, rnd(i + 2) * 256, 2, 2); } }),
}), []);
const LotWorld: React.FC<{ t: number }> = ({ t }) => {
  const T = useLotTex();
  const glow = useGlow();
  const blockM = useMemo(() => { const m = T.block.clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(4, 1.4); m.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: m, roughness: 0.9 }); }, [T]);
  const asphaltM = useMemo(() => { const m = T.asphalt; m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(5, 5); return new THREE.MeshPhysicalMaterial({ map: m, roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08 }); }, [T]);
  const conc = useMemo(() => new THREE.MeshStandardMaterial({ map: T.concrete, roughness: 0.85 }), [T]);
  const WX = -1.28; // mặt ngoài tường
  const wall = (z0: number, z1: number, y0: number, y1: number, k: number) => (
    <mesh key={k} position={[WX, (y0 + y1) / 2, (z0 + z1) / 2]} rotation={[0, -Math.PI / 2, 0]} material={blockM}><planeGeometry args={[z1 - z0, y1 - y0]} /></mesh>
  );
  return (
    <group>
      {/* tường ngoài đồn (chừa ô cửa và cửa sổ phòng điều phối) */}
      {wall(-9, -1.3, GROUND_Y, 3.4, 0)}
      {wall(-1.3, -0.2, GROUND_Y, 0.95, 1)}
      {wall(-1.3, -0.2, 2.05, 3.4, 2)}
      {wall(-0.2, EXIT_DOOR.z0, GROUND_Y, 3.4, 3)}
      {wall(EXIT_DOOR.z0, EXIT_DOOR.z1, EXIT_DOOR.h, 3.4, 4)}
      {wall(EXIT_DOOR.z1, 9, GROUND_Y, 3.4, 5)}
      {/* mái che nhỏ + đèn tường có lồng */}
      <mesh position={[WX - 0.55, 2.5, 1.0]}><boxGeometry args={[1.1, 0.08, 1.9]} /><meshStandardMaterial color="#2c2e30" roughness={0.6} /></mesh>
      <group position={[WX - 0.08, 2.28, 1.0]}>
        <mesh><boxGeometry args={[0.12, 0.2, 0.16]} /><meshStandardMaterial color="#232425" roughness={0.6} /></mesh>
        <mesh position={[-0.065, 0, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.1, 0.14]} /><meshBasicMaterial color="#ffd9a0" toneMapped={false} /></mesh>
        <sprite position={[-0.1, 0, 0]} scale={[0.7, 0.7, 1]}><spriteMaterial map={glow} color="#ffcc88" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.7} /></sprite>
        <pointLight position={[-0.3, -0.1, 0]} color="#ffc98a" intensity={5} distance={7} decay={2} />
      </group>
      {/* thềm bê tông + 1 bậc xuống bãi */}
      <mesh position={[(STOOP.x0 + STOOP.x1) / 2, -0.15, (STOOP.z0 + STOOP.z1) / 2]} material={conc}><boxGeometry args={[STOOP.x1 - STOOP.x0, 0.3, STOOP.z1 - STOOP.z0]} /></mesh>
      <mesh position={[STOOP.x0 - 0.15, -0.225, (STOOP.z0 + STOOP.z1) / 2]} material={conc}><boxGeometry args={[0.3, 0.15, STOOP.z1 - STOOP.z0]} /></mesh>
      {/* lan can ống thép bên trái thềm */}
      {[[-1.4, STOOP.z1 - 0.05], [-2.15, STOOP.z1 - 0.05]].map(([x, z], i) => <mesh key={i} position={[x, 0.45, z]}><cylinderGeometry args={[0.022, 0.022, 0.9, 10]} /><meshStandardMaterial color="#c9a227" roughness={0.5} metalness={0.4} /></mesh>)}
      <mesh position={[-1.78, 0.9, STOOP.z1 - 0.05]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 0.8, 10]} /><meshStandardMaterial color="#c9a227" roughness={0.5} metalness={0.4} /></mesh>
      {/* mặt nhựa ướt + vạch đỗ */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-12, GROUND_Y, 2]} material={asphaltM}><planeGeometry args={[22, 30]} /></mesh>
      {[-1.9, 3.7].map((z) => <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[-4.8, GROUND_Y + 0.004, z]}><planeGeometry args={[3.6, 0.1]} /><meshStandardMaterial color="#b9b5a8" roughness={0.5} transparent opacity={0.7} /></mesh>)}
      {/* đèn cột natri (cùng chỗ thấy qua cửa sổ ở C01–C08) */}
      <group position={[-6.5, GROUND_Y, -3.2]}>
        <mesh position={[0, 2.5, 0]}><cylinderGeometry args={[0.06, 0.08, 5, 12]} /><meshStandardMaterial color="#2a2c2e" /></mesh>
        <mesh position={[0.35, 4.95, 0]}><boxGeometry args={[0.7, 0.12, 0.25]} /><meshStandardMaterial color="#2a2c2e" /></mesh>
        <mesh position={[0.55, 4.88, 0]}><boxGeometry args={[0.3, 0.02, 0.18]} /><meshBasicMaterial color="#ffb259" toneMapped={false} /></mesh>
        <sprite position={[0.55, 4.8, 0]} scale={[2.2, 2.2, 1]}><spriteMaterial map={glow} color="#ffb060" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.7} /></sprite>
        <pointLight position={[0.55, 4.6, 0]} color="#ff9e45" intensity={70} distance={16} decay={2} />
      </group>
      {/* hàng rào lưới + rừng thông tối phía sau */}
      {Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[-10.5, 0.7, -5 + i * 1.6]}><cylinderGeometry args={[0.03, 0.03, 2.0, 8]} /><meshStandardMaterial color="#4a4d50" metalness={0.6} roughness={0.5} /></mesh>)}
      <mesh position={[-10.5, 0.7, 4.6]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[19.2, 2.0]} /><meshStandardMaterial color="#5a5e62" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-4.8 + (i - 6) * 0.9 + rnd(i) * 0.4, 0.7, 12.5]}><cylinderGeometry args={[0.03, 0.03, 2.0, 8]} /><meshStandardMaterial color="#4a4d50" metalness={0.6} roughness={0.5} /></mesh>)}
      {Array.from({ length: 70 }, (_, i) => {
        const side = i < 35, k = side ? i : i - 35;
        const x = side ? -12.5 - rnd(i) * 7 : -14 + k * 0.75 + rnd(i) * 0.6, z = side ? -6 + k * 0.62 + rnd(i + 3) * 0.5 : 14 + rnd(i + 9) * 6;
        const h = 7 + rnd(i + 20) * 7;
        return <mesh key={i} position={[x, GROUND_Y + h / 2, z]}><coneGeometry args={[1.0 + rnd(i + 30) * 0.6, h, 7]} /><meshStandardMaterial color="#0c120d" roughness={1} /></mesh>;
      })}
      <StationExterior blockM={blockM} asphaltM={asphaltM} glow={glow} />
    </group>
  );
};
// C08c: hông bắc + mặt đông của đồn (khối nhà x −1,28…4,2; z −9…9), mái, 2 cửa sổ sáng đèn, đèn tường; lối xe nhựa dọc hông bắc ra đường hạt 9
const ST = { x0: -1.28, x1: 4.2, z0: -9, z1: 9, h: 3.4 };
const StationExterior: React.FC<{ blockM: THREE.Material; asphaltM: THREE.Material; glow: THREE.Texture }> = ({ blockM, asphaltM, glow }) => {
  const winTex = useMemo(() => canvasTex(128, 96, (c) => {
    c.fillStyle = "#e8c48a"; c.fillRect(0, 0, 128, 96);
    for (let y = 4; y < 96; y += 8) { c.fillStyle = "rgba(120,86,48,.55)"; c.fillRect(0, y, 128, 3); } // rèm lá sách
    c.fillStyle = "rgba(40,30,20,.5)"; c.fillRect(70, 40, 30, 56); // bóng tủ hồ sơ
  }), []);
  const W = ST.x1 - ST.x0, Y0 = GROUND_Y;
  return (
    <group>
      {/* tường bắc (nhìn từ lối xe) + tường đông */}
      <mesh position={[(ST.x0 + ST.x1) / 2, (Y0 + ST.h) / 2, ST.z1]} material={blockM}><planeGeometry args={[W, ST.h - Y0]} /></mesh>
      <mesh position={[ST.x1, (Y0 + ST.h) / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={blockM}><planeGeometry args={[ST.z1 - ST.z0, ST.h - Y0]} /></mesh>
      {/* mái bằng + diềm mái */}
      <mesh position={[(ST.x0 + ST.x1) / 2, ST.h + 0.08, 0]}><boxGeometry args={[W + 0.3, 0.16, ST.z1 - ST.z0 + 0.3]} /><meshStandardMaterial color="#232527" roughness={0.7} /></mesh>
      {/* 2 cửa sổ sáng đèn có rèm */}
      {[0.4, 2.6].map((x) => <group key={x} position={[x, 1.35, ST.z1 + 0.01]}>
        <mesh><planeGeometry args={[1.1, 0.9]} /><meshBasicMaterial map={winTex} color="#a88f6a" toneMapped={false} /></mesh>
        <mesh position={[0, 0, 0.01]}><boxGeometry args={[1.18, 0.05, 0.04]} /><meshStandardMaterial color="#3d4044" metalness={0.7} roughness={0.45} /></mesh>
        <mesh position={[0, -0.47, 0.03]}><boxGeometry args={[1.2, 0.05, 0.08]} /><meshStandardMaterial color="#5a5852" roughness={0.8} /></mesh>
        <pointLight position={[0, 0, 0.6]} color="#ffcf90" intensity={1.6} distance={4} decay={2} />
      </group>)}
      {/* đèn tường có lồng trên lối xe */}
      <group position={[1.5, 2.6, ST.z1 + 0.08]}>
        <mesh><boxGeometry args={[0.16, 0.22, 0.12]} /><meshStandardMaterial color="#232425" roughness={0.6} /></mesh>
        <mesh position={[0, 0, 0.065]}><planeGeometry args={[0.12, 0.15]} /><meshBasicMaterial color="#ffd9a0" toneMapped={false} /></mesh>
        <sprite position={[0, 0, 0.1]} scale={[0.8, 0.8, 1]}><spriteMaterial map={glow} color="#ffcc88" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.7} /></sprite>
        <pointLight position={[0, -0.2, 0.4]} color="#ffc98a" intensity={6} distance={7} decay={2} />
      </group>
      {/* lối xe nhựa: từ bãi dọc hông bắc tới qua góc đông 1,3 m, rồi nối đường đất */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(ST.x0 - 0.3 + ST.x1 + 1.3) / 2, GROUND_Y + 0.003, 11.2]} material={asphaltM}><planeGeometry args={[ST.x1 + 1.3 - ST.x0 + 0.3, 4.6]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ST.x1 + 0.65, GROUND_Y + 0.003, 7.2]} material={asphaltM}><planeGeometry args={[1.3, 3.6]} /></mesh>
      {/* bó vỉa bê tông chân tường bắc */}
      <mesh position={[(ST.x0 + ST.x1) / 2, GROUND_Y + 0.06, ST.z1 + 0.12]}><boxGeometry args={[W, 0.12, 0.24]} /><meshStandardMaterial color="#6f6b63" roughness={0.9} /></mesh>
    </group>
  );
};
// mưa: rơi khắp bãi, không rơi dưới mái che và trong xe
const N_RAIN = 2600;
const LotRain: React.FC<{ t: number }> = ({ t }) => {
  const v = t > CTL.cStart ? cSpeed(t - CTL.cStart) : 0; // C08c: xe đứng yên trong hệ này → hạt mưa xiên về sau theo tốc độ
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_RAIN * 6), 3)); return g; }, []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < N_RAIN; i++) {
    const x = -1.35 - rnd(i) * 9, z = -3 + rnd(i + 1e4) * 10;
    const H = 6, sp = 9 + rnd(i + 2e4) * 2.5;
    const y = GROUND_Y + H - ((rnd(i + 3e4) * H + t * sp) % H);
    const underRoof = t < CTL.cRoll + 0.3 && x > -2.4 && z > 0.05 && z < 1.95 && y < 2.5;
    const lx = x - CAR_C[0], lz = z - CAR_C[2];
    const inCar = Math.abs(lx) < 0.95 && Math.abs(lz) < 2.3 && y < GROUND_Y + 1.6;
    if (underRoof || inCar) { pos.setXYZ(i * 2, 0, -50, 0); pos.setXYZ(i * 2 + 1, 0, -50, 0); continue; }
    pos.setXYZ(i * 2, x, y, z);
    pos.setXYZ(i * 2 + 1, x + 0.015, y - 0.24, z + 0.01 - v * 0.012);
  }
  pos.needsUpdate = true;
  return <lineSegments geometry={geo}><lineBasicMaterial color="#c4b29a" transparent opacity={0.16 * (1 - kDrive(t))} depthWrite={false} /></lineSegments>;
};

// ---------------------------------------------------------------- cảnh
// probe: danh sách thời điểm, mỗi thời điểm 4 khung (khung cuối mới đúng camera)
// C08c: thế giới (đồn, bãi, đường hạt 9 của C09) đặt trong một nhóm trôi ngược theo xe; xe + camera + tay đứng yên ở CAR_C
const DirLight: React.FC<{ p: V3; color: string; i: number }> = ({ p, color, i }) => {
  const l = useMemo(() => { const d = new THREE.DirectionalLight(color, i); return d; }, [color]);
  l.position.set(...p); l.intensity = i; l.target.position.set(0, 0, 0);
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
const Hemi: React.FC<{ t: number }> = ({ t }) => {
  const h = useMemo(() => new THREE.HemisphereLight(), []);
  const k = kDrive(t);
  h.color.set("#2c3850").lerp(new THREE.Color("#2a3a58"), k); h.groundColor.set("#120f0c").lerp(new THREE.Color("#0d0b09"), k);
  h.intensity = lerp(lerp(0.35, 0.55, smooth(t, LTL.outA, LTL.outB)), 0.9, k);
  if (ARR >= 0) { const s = kScene(ARR); h.color.lerp(new THREE.Color("#2b3a52"), s); h.groundColor.lerp(new THREE.Color("#0b0a08"), s); h.intensity = lerp(0.9, 0.6, s); }
  return <primitive object={h} />;
};
const W_DRIVE = poseM(CTL.cEnd).multiply(new THREE.Matrix4().makeTranslation(0, 0, CAB_Z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); // hệ C09 (Drive.tsx) trong hệ Lot
const zDrive = (lotX: number) => PEND.x + CAB_Z - lotX; // z trong hệ C09 của mặt cắt x = lotX (hệ Lot)
const DriveWorld: React.FC<{ t: number }> = ({ t }) => {
  const k = kDrive(t);
  return (
    <group matrixAutoUpdate={false} matrix={W_DRIVE}>
      <DirLight p={[-20, 30, 10]} color="#6f86ad" i={0.7 * k} />
      <DirLight p={[-8, 6, -4]} color="#5c6f92" i={0.6 * k} />
      <Road zMax={zDrive(ST.x1 + 1.0)} vergeMax={[zDrive(ST.x1), zDrive(-1.0)]} />
      <PineForest zMax={[zDrive(ST.x1 + 2), zDrive(ST.x0)]} />
      <MilePost />
      <Van t={t - CTL.cEnd} />
    </group>
  );
};

// đèn pin cảnh sát (nhôm đen, dài 30 cm): +z cục bộ = đầu đèn. Tia sáng là SpotLight riêng (vị trí do BodyRig tính)
const Flashlight: React.FC<{ fref: FlashRef }> = ({ fref }) => {
  const { scene } = useThree();
  const g = useMemo(() => new THREE.Group(), []);
  const light = useMemo(() => new THREE.SpotLight("#f4f6ff", 0, 25, deg(18), 0.5, 2), []);
  useLayoutEffect(() => { scene.add(light.target); return () => { scene.remove(light.target); }; }, [scene, light]);
  const glow = useGlow();
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: "#17181a", roughness: 0.45, metalness: 0.6 }), []);
  const knurl = useMemo(() => new THREE.MeshStandardMaterial({ color: "#0e0f10", roughness: 0.8, metalness: 0.4 }), []);
  g.matrixAutoUpdate = false; g.matrix.copy(fref.m); g.visible = fref.on;
  light.position.copy(fref.lp); light.target.position.copy(fref.lt); light.target.updateMatrixWorld(); light.intensity = fref.i;
  const lit = fref.i > 0 ? 1 : 0;
  return (
    <>
      <primitive object={g}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.03]} material={body}><cylinderGeometry args={[0.017, 0.017, 0.2, 18]} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]} material={knurl}><cylinderGeometry args={[0.0185, 0.0185, 0.09, 18]} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]} material={body}><cylinderGeometry args={[0.027, 0.018, 0.06, 20]} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.145]} material={body}><cylinderGeometry args={[0.028, 0.028, 0.03, 20]} /></mesh>
        <mesh position={[0, 0, 0.161]}><circleGeometry args={[0.024, 24]} /><meshBasicMaterial color={lit ? "#fbfcff" : "#3a3d42"} toneMapped={!lit} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.14]} material={knurl}><cylinderGeometry args={[0.019, 0.019, 0.025, 18]} /></mesh>
        <mesh position={[0, 0.019, -0.137]} material={body}><boxGeometry args={[0.012, 0.006, 0.012]} /></mesh> {/* công tắc đuôi */}
        {lit > 0 && <sprite position={[0, 0, 0.2]} scale={[0.22, 0.22, 1]}><spriteMaterial map={glow} color="#eef2ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.75} /></sprite>}
      </primitive>
      <primitive object={light} />
    </>
  );
};
// ---------------------------------------------------------------- C22–C25: cuốn sổ bìa xanh (giấy kẻ dòng, chữ viết tay bằng mực xanh đen)
const pageTex = (draw: (c: CanvasRenderingContext2D) => void) => canvasTex(512, 716, (c) => {
  c.fillStyle = "#efe7d6"; c.fillRect(0, 0, 512, 716);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(120,100,70,${0.02 + rnd(i) * 0.03})`; c.fillRect(rnd(i + 3) * 512, rnd(i + 7) * 716, 2, 2); }
  c.strokeStyle = "rgba(90,120,170,.42)"; c.lineWidth = 2; for (let y = 96; y < 716; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
  c.strokeStyle = "rgba(190,60,60,.45)"; c.beginPath(); c.moveTo(58, 0); c.lineTo(58, 716); c.stroke();
  draw(c);
});
// chữ viết tay: từng chữ cái lệch nhẹ, nghiêng; "run" = độ run tay
const hand = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, run: number, seed: number, color = "rgba(22,30,62,.9)") => {
  c.fillStyle = color; c.font = `italic ${size}px 'DejaVu Sans'`;
  let cx = x;
  [...text].forEach((ch, i) => {
    const j = seed * 31 + i;
    c.save(); c.translate(cx, y + run * (rnd(j) - 0.5) * size * 0.12); c.rotate(run * (rnd(j + 9) - 0.5) * 0.12 - 0.04);
    c.fillText(ch, 0, 0); c.restore();
    cx += c.measureText(ch).width * (0.96 + run * (rnd(j + 4) - 0.5) * 0.08);
  });
  return cx;
};
const TRAIL_LINES = [
  ["LOST PINE TRAIL", "Oct 2  trailhead 6:40", "mile 3  creek low", "back 2:10 pm", "", "Oct 9  loop north", "fog on ridge", "mile 9  turn back"],
  ["Oct 16  Lost Pine", "trailhead 7:05", "mile 6  lookout", "deer x2", "", "Oct 23  rain", "mile 11  new gate?", "road 9 closed"],
  ["Oct 30", "Lost Pine  mile 12", "van again", "same plate", "", "Nov 6", "mile 12  lights", "don't go alone"],
];
const useNotebookTex = () => useMemo(() => ({
  cover: canvasTex(256, 360, (c) => {
    c.fillStyle = "#2c4a6e"; c.fillRect(0, 0, 256, 360);
    for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(0,0,0,${0.05 + rnd(i) * 0.08})`; c.fillRect(rnd(i + 1) * 256, rnd(i + 2) * 360, 3, 3); }
    c.fillStyle = "#dfe6ee"; c.fillRect(40, 60, 176, 54); c.fillStyle = "#1c2a40"; c.font = "bold 20px 'DejaVu Sans'"; c.fillText("FIELD NOTES", 62, 95);
  }),
  inside: canvasTex(64, 64, (c) => { c.fillStyle = "#d9cfbd"; c.fillRect(0, 0, 64, 64); }),
  pages: TRAIL_LINES.map((L, k) => pageTex((c) => L.forEach((ln, i) => ln && hand(c, ln, 70, 90 + 34 * i - 6, k === 0 && i === 0 ? 30 : 27, 0.6, k * 20 + i)))),
  backs: [0, 1, 2].map((k) => pageTex((c) => hand(c, ["Nov 13  mile 12", "Nov 20", "--"][k], 70, 124, 27, 0.6, 90 + k))),
  // trang cuối: chữ to, run; dưới là „MI 12" gạch hai lần, mực nhoè
  last: pageTex((c) => {
    hand(c, "2:15 \u2013", 76, 160, 64, 2.2, 501);
    hand(c, "Call the night", 76, 262, 58, 2.4, 502);
    hand(c, "detective.", 76, 360, 58, 2.6, 503);
    const x1 = hand(c, "MI 12", 120, 530, 54, 1.4, 504);
    c.strokeStyle = "rgba(22,30,62,.92)"; c.lineWidth = 6; c.lineCap = "round";
    [[0, -18, -10], [6, -30, -26]].forEach(([dx, y0, y1]) => { c.beginPath(); c.moveTo(108 + dx, 530 + y0); c.lineTo(x1 + 10, 530 + y1); c.stroke(); });
    const g = c.createRadialGradient(220, 512, 6, 220, 512, 90); g.addColorStop(0, "rgba(30,40,80,.35)"); g.addColorStop(1, "rgba(30,40,80,0)");
    c.fillStyle = g; c.fillRect(110, 430, 240, 170); // mực nhoè (nước mưa)
  }),
}), []);
type NbRef = { m: THREE.Matrix4; on: boolean };
const Notebook: React.FC<{ ta: number }> = ({ ta }) => {
  const tx = useNotebookTex();
  const m = NBREF.m.clone(), p = NBREF; // do BodyRig ghi trong cùng khung hình (sổ gắn vào bàn tay trái); clone: R3F chỉ áp prop khi đổi đối tượng
  const mats = useMemo(() => ({
    cover: new THREE.MeshStandardMaterial({ map: tx.cover, roughness: 0.7 }),
    edge: new THREE.MeshStandardMaterial({ color: "#e6dcc8", roughness: 0.9 }),
    inside: new THREE.MeshStandardMaterial({ map: tx.inside, roughness: 0.9, side: THREE.DoubleSide }),
    pages: tx.pages.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })),
    backs: tx.backs.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })),
    last: new THREE.MeshStandardMaterial({ map: tx.last, roughness: 0.9 }),
  }), [tx]);
  const W = NB_W, H = NB_H, T = NB_T;
  // lá giấy lật quanh gáy (x = 0): góc 0 = nằm trên trang phải, π = nằm sang trái; bìa trước cũng vậy
  const leaf = (ang: number, z: number, front: THREE.Material, back: THREE.Material, key: string) => (
    <group key={key} rotation={[0, -ang, 0]} position={[0, 0, z]}>
      <mesh position={[W / 2, 0, 0.0004]} material={front}><planeGeometry args={[W, H]} /></mesh>
      <mesh position={[W / 2, 0, -0.0004]} rotation={[0, Math.PI, 0]} material={back}><planeGeometry args={[W, H]} /></mesh>
    </group>
  );
  return (
    <group matrixAutoUpdate={false} matrix={m}>
      {/* khối giấy + bìa sau (bên phải gáy) */}
      <mesh position={[W / 2, 0, -T / 2]} material={mats.edge}><boxGeometry args={[W, H, T]} /></mesh>
      <mesh position={[W / 2, 0, 0.0002]} material={mats.last}><planeGeometry args={[W, H]} /></mesh>
      <mesh position={[W / 2, 0, -T - 0.001]} rotation={[0, Math.PI, 0]} material={mats.cover}><planeGeometry args={[W, H]} /></mesh>
      {[2, 1, 0].map((k) => leaf(Math.PI * p.flips[k] * 0.985, 0.0012 + 0.0008 * (p.flips[k] > 0.5 ? k : 2 - k), mats.pages[k], mats.backs[k], "p" + k))}
      {leaf(Math.PI * p.open * 0.97, p.open > 0.5 ? 0.0006 : 0.004, mats.cover, mats.inside, "c")}
    </group>
  );
};
// C14b–C16: thế giới Drive (đường hạt 9, rừng, lối rẽ, bán tải, xe Cole = SceneWorld) trôi ngược theo xe; đèn trời của Drive → của C15
const ArriveWorld: React.FC<{ ta: number; sa: NonNullable<ReturnType<typeof useSceneAssets>> }> = ({ ta, sa }) => {
  const k = kScene(ta);
  // mặt đường đất bóng nước của C15: vệt loá đèn bán tải trên vũng nước hiện trong gương chiếu hậu như đèn xe bám theo sau
  // → đưa mặt đất sang lớp 1 (camera chính thấy, gương không thấy)
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => { ref.current?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.type === "PlaneGeometry" && Math.abs(m.rotation.x + Math.PI / 2) < 1e-3) m.layers.set(1); }); }, []);
  return (
    <group matrixAutoUpdate={false} matrix={envArr(ta)}>
      <DirLight p={[-20, 30, 10]} color="#6f86ad" i={0.7 * (1 - k)} />
      <DirLight p={[-8, 6, -4]} color="#5c6f92" i={0.6 * (1 - k)} />
      <Road gapR={ROAD_GAP_R} />
      <PineForest cull={cullForRoad} many />
      <MilePost />
      <Van t={ARR_T0 + ta} />
      <group ref={ref}><ForestRoadWorld tS={ta - ARR_END} assets={sa} /></group>
      {ta >= C17_T && <group matrixAutoUpdate={false} matrix={W_SCENE}><ColePerson t={ta >= C22_T ? CABIN_DURATION_S + 0.03 * (ta - C22_T) : ta >= C20_T ? ta - C20_T : ta - C17_T} src={sa.person} hatSrc={sa.hat} /></group>}
      <group matrixAutoUpdate={false} matrix={W_SCENE}><DirLight p={[-20, 30, 10]} color="#6f86ad" i={0.9 * k} /></group>
      {ta >= C22_T && <group matrixAutoUpdate={false} matrix={W_SCENE}><MyPrints ta={ta} /></group>}
      {ta >= C36_T + TA.car[0] && ta < C36_T + TA.caroff + 0.06 && <group matrixAutoUpdate={false} matrix={W_SCENE}><FarCar tl={ta - C36_T} /></group>}
    </group>
  );
};

// C40: xe ở xa trên đường: hai đèn pha chạy chậm lại, dừng, rồi tắt (thân xe chìm trong tối)
const FarCar: React.FC<{ tl: number }> = ({ tl }) => {
  const halo = useGlow();
  const p = taFarCar(tl), k = 1 - smooth(tl, TA.caroff, TA.caroff + 0.05);
  return (
    <group position={[p.x, p.y, p.z]}>
      {[-0.75, 0.75].map((x) => <sprite key={x} position={[x, 0, 0]} scale={[1.6, 1.6, 1]}><spriteMaterial map={halo} color="#ffe9c8" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={k} fog={false} /></sprite>)}
      <mesh position={[0, 0.2, 1.8]}><boxGeometry args={[1.9, 1.3, 4.4]} /><meshStandardMaterial color="#0a0b0d" roughness={0.6} /></mesh>
    </group>
  );
};
// dấu giày in trong bùn ướt (C29–C31): đế ủng có rãnh, nước đọng trong vết lõm phản chiếu đèn pin
const MyPrints: React.FC<{ ta: number }> = ({ ta }) => {
  const list = useMemo(() => myPrints(), []);
  const tex = useMemo(() => canvasTex(128, 320, (c) => {
    c.clearRect(0, 0, 128, 320);
    c.fillStyle = "#fff";
    c.beginPath(); c.ellipse(64, 95, 50, 88, 0, 0, Math.PI * 2); c.fill(); // mũi + lòng bàn chân
    c.beginPath(); c.ellipse(64, 255, 40, 58, 0, 0, Math.PI * 2); c.fill(); // gót
    c.fillStyle = "#000"; for (let y = 30; y < 300; y += 22) c.fillRect(22, y, 84, 7); // rãnh đế
  }, false), []);
  return (
    <>
      {list.filter((p) => ta >= p[4]).map(([x, z, yaw, side], i) => (
        <mesh key={i} position={[x, 0.006, z]} rotation={[-Math.PI / 2, 0, yaw + Math.PI]} scale={[side, 1, 1]} receiveShadow>
          <planeGeometry args={[0.11, 0.28]} />
          <meshStandardMaterial color="#120e0b" roughness={0.12} metalness={0.15} alphaMap={tex} alphaTest={0.5} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
    </>
  );
};

export const Mile14LotRaw: React.FC<{ at?: number; debug?: boolean; probe?: number[]; micv?: number[][]; ext?: number[]; c08c?: boolean; arr?: number; xchk?: boolean; thumb?: number[] }> = ({ at, debug, probe, micv, ext: extIn, c08c, arr, xchk, thumb }) => {
  const frame = useCurrentFrame();
  XCHK = !!xchk; if (typeof window !== "undefined") (window as any).PHDBG = !!xchk;
  const [fontOk, setFontOk] = useState(false);
  const [fontH] = useState(() => delayRender("DejaVu Sans"));
  useEffect(() => { loadFonts().catch(() => undefined).then(() => { setFontOk(true); continueRender(fontH); }); }, [fontH]);
  const pi = probe ? Math.min(probe.length - 1, Math.floor(frame / 4)) : 0;
  const tIn = probe ? probe[pi] : at ?? ((c08c ? 560 : 0) + frame) / LOT_FPS;
  // chế độ arrive: tIn = giây kể từ đầu C14b khi có probe/at, còn không thì arr + khung/30
  ARR = arr === undefined ? -1 : probe || at !== undefined ? tIn : arr + frame / LOT_FPS;
  const t = ARR >= 0 ? CTL.cEnd : tIn;
  // chế độ Scene.tsx (Cole, kính bán tải, vũng nước capô) theo đoạn; t0 theo đồng hồ SceneWorld (= ta − ARR_END)
  // C22+: Cole đứng sát sau lưng (ngoài khung), nhìn vào cổ tôi — giọng "That's you." phát ra ngay bên cạnh
  if (ARR >= C22_T) { const me = carW(-1.3, 0, 0.1); setColeAt(carW(-2.6, 0, -0.95), me); } else setColeAt(null); // ngoài tầm quét của cánh cửa phụ, ngoài khung hình
  setTruckDoor(ARR >= C29_T ? nbDoorAng(NB.dur) * muTruck(ARR - C29_T).door : ARR >= C22_T ? nbDoorAng(ARR - C22_T) : 0); // C22: cửa ghế phụ mở; C33: tự sập
  setTruckFlash(ARR >= C29_T ? muTruck(ARR - C29_T).flash : 0);
  setColeMix(coleMix(ARR));
  setColePhone(ARR >= C26_T ? coleState(ARR) : null); // C26+: điện thoại, tay Cole (IK)
  if (ARR >= C29_T && ARR < C36_T) { const c = muColeAt(ARR - C29_T); setColeAt([c.x, 0, c.z], carW(-1.3, 0, 0.1)); }
  setTarpPhone(ARR >= C41_T ? smooth(ARR - C41_T, RA.tarpphone[0], RA.tarpphone[1]) : 0);
  if (ARR >= C41_T) { const c = raColeAt(ARR - C41_T), me = taEye(TA.dur); setColeAt([c.x, 0, c.z], [me.x, 0, me.z]); }
  else if (ARR >= C36_T) { const tl = Math.min(ARR - C36_T, TA.dur), c = taColeAt(tl), me = taEye(tl); const f0 = carW(-1.3, 0, 0.1), k = smooth(tl, 1.4, 3.2); setColeAt([c.x, 0, c.z], [lerp(f0[0], me.x, k), 0, lerp(f0[2], me.z, k)]); }
  // ẢNH BÌA (không phải khung trong video): máy đặt sát mặt Cole lúc "Back off!", hơi thấp nhìn lên; tấm bạt có điện thoại sáng ở phía sau
  // thumb = [khoảng cách m, góc lệch độ, cao máy m, nâng điểm nhìn m, kéo điểm nhìn về tấm bạt 0..1]
  let ext = extIn;
  if (thumb) {
    setTarpPhone(1);
    const [dist, ang, cy, up, toT] = thumb, c = muColeAt(ARR - C29_T), face = c.clone().setY(1.35), tarp = vS(carW(...TARP_C));
    const d = muEye(ARR - C29_T).sub(face).setY(0).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), deg(ang));
    const cam = face.clone().add(d.multiplyScalar(dist)).setY(cy), look = face.clone().lerp(tarp, toT).add(new THREE.Vector3(0, up, 0));
    const P = sceneToLot([cam.x, cam.y, cam.z], ARR), Q = sceneToLot([look.x, look.y, look.z], ARR);
    ext = [P.x, P.y, P.z, Q.x, Q.y, Q.z];
  }
  if (ARR >= C20_T) setSceneMode("cabin", C20_T - ARR_END); else if (ARR >= C17_T) setSceneMode("talk", C17_T - ARR_END); else setSceneMode("walk", 0);
  const sa = useSceneAssets(arr !== undefined);
  const fref = useMemo<FlashRef>(() => ({ m: new THREE.Matrix4(), on: false, lp: new THREE.Vector3(), lt: new THREE.Vector3(), i: 0 }), []);
  const envM = carM.clone().multiply(poseM(t).invert());
  if (micv && micv.length) { const v = micv[Math.min(micv.length - 1, pi)]; MIC_OFF_P = v.slice(0, 3); MIC_G_P = v[3]; MIC_TH_P = v[4] ?? MIC_TH_P; }
  const remy = useRemy();
  const car = useRemy("mile14/car_police.fbx");
  const kref = useMemo(() => ({ m: new THREE.Matrix4(), on: true }), []);
  const mref = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  const micOn = (t >= LTL.squelch && t < LTL.mari[1] + 0.1) || (t >= LTL.me[0] - 0.15 && t < LTL.me[1] + 0.1);
  return (
    <AbsoluteFill style={{ background: "#04070a" }}>
      {remy && car && (arr === undefined || sa) && <ThreeCanvas width={1920} height={1080} gl={{ antialias: true }} camera={{ fov: VFOV, near: 0.02, far: 120 }}>
        <CameraRig t={t} ext={ext} />
        {debug && <ambientLight intensity={5} />}
        <Hemi t={t} />
        {ARR < 0 && <group matrixAutoUpdate={false} matrix={envM}>
          <DirLight p={[-20, 30, 10]} color="#6f86ad" i={0.35 * (1 - kDrive(t))} />
          <Room t={OFFICE_DURATION_S + t} exit={exitAngle(t)} />
          <LotWorld t={t} />
          <DriveWorld t={t} />
        </group>}
        {ARR >= 0 && sa && <ArriveWorld ta={ARR} sa={sa} />}
        <Patrol t={t} src={car} />
        {ARR < 0 && <LotRain t={t} />}
        <BodyRig t={t} src={remy} kref={kref} mref={mref} fref={fref} />
        {ARR >= 0 && <Flashlight fref={fref} />}
        {ARR >= C22_T && ARR < C26_T + 1.2 && fontOk && <Notebook ta={ARR} />}{/* C26: sổ hạ xuống ngoài khung rồi nhét vào túi áo khoác */}
        {/* bộ đàm chỉ hiện khi tay trái cầm lên (0:01–0:04 tiếng Mari vọng từ bộ đàm đeo người, ngoài khung) */}
        {t > LTL.pttA && t < LTL.pttOff + 0.25 && <ShoulderMic t={t} mref={mref} on={micOn} />}
        {ARR >= C36_T + TA.follow[0] && <ShoulderMic t={0} mref={mref} on={ARR >= C41_T && raRadioOn(ARR - C41_T)} />}{/* radio kẹp vai (C41–C46) */}
        <HeldKeys t={t} kref={kref} />
      </ThreeCanvas>}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.5) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
