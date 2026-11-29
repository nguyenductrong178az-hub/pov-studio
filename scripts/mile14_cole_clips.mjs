// Chuyển các động tác Mixamo (Remy, FBX có da ~30 MB) thành clip JSON gọn cho Cole: public/mile14/anim/<tên>.json
// - bỏ chuyển động gốc ngang (Hips x/z giữ nguyên khung đầu) vì Lot.tsx tự dời vị trí Cole
// - "mirror": lật trái ↔ phải (Look Over Shoulder gốc ngoái qua vai phải, Cole cần ngoái qua vai trái)
//   node scripts/mile14_cole_clips.mjs
import fs from "fs";
globalThis.window = globalThis; globalThis.self = globalThis;
globalThis.document = { createElementNS: () => ({ style: {}, getContext: () => null, addEventListener() {}, removeEventListener() {} }), createElement: () => ({ style: {}, getContext: () => null }) };
globalThis.URL.createObjectURL = () => "blob:x";
const THREE = await import("three");
const { FBXLoader } = await import("three/examples/jsm/loaders/FBXLoader.js");
console.warn = () => {};
const SRC = "public/mile14/anim";
const JOBS = [
  ["idle", "idle2.fbx", {}],
  ["back", "back.fbx", {}],
  ["terr", "terrified.fbx", { range: [2, 9] }],
  ["lookL", "look-shoulder.fbx", { mirror: true }],
  ["reach", "reach.fbx", {}],
];
const swap = (n) => n.replace(/Left|Right/g, (m) => (m === "Left" ? "Right" : "Left"));
for (const [name, file, opt] of JOBS) {
  const buf = fs.readFileSync(`${SRC}/${file}`);
  const g = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), "");
  const c = [...g.animations].sort((a, b) => b.duration - a.duration)[0];
  const tracks = [];
  for (const t of c.tracks) {
    let tn = t.name, v = Float32Array.from(t.values);
    if (/\.scale$/.test(tn)) continue;
    if (/\.position$/.test(tn) && !/Hips/.test(tn)) continue; // chỉ hông có vị trí
    if (/Hips\.position$/.test(tn)) for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
    if (opt.mirror) {
      tn = swap(tn);
      if (/quaternion$/.test(tn)) for (let i = 0; i < v.length; i += 4) { v[i + 1] = -v[i + 1]; v[i + 2] = -v[i + 2]; }
      else if (/position$/.test(tn)) for (let i = 0; i < v.length; i += 3) v[i] = -v[i];
    }
    const T = /quaternion$/.test(tn) ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    tracks.push(new T(tn, Array.from(t.times), Array.from(v)));
  }
  let clip = new THREE.AnimationClip(name, c.duration, tracks);
  if (opt.range) { clip = THREE.AnimationUtils.subclip(clip, name, Math.round(opt.range[0] * 30), Math.round(opt.range[1] * 30), 30); }
  fs.writeFileSync(`${SRC}/${name}.json`, JSON.stringify(THREE.AnimationClip.toJSON(clip)));
  // kiểm tra: vị trí hai bàn tay (so với hông) ở giữa clip
  const g2 = g; const m = new THREE.AnimationMixer(g2); m.clipAction(clip).play(); m.setTime(clip.duration * 0.4); g2.updateMatrixWorld(true);
  const B = {}; g2.traverse((o) => { if (o.isBone) B[o.name.replace("mixamorig", "")] = o; });
  const h = B.Hips.getWorldPosition(new THREE.Vector3()), f = (n) => { const p = B[n].getWorldPosition(new THREE.Vector3()).sub(h); return `${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)}`; };
  const hf = new THREE.Vector3(0, 0, 1).applyQuaternion(B.Head.getWorldQuaternion(new THREE.Quaternion()));
  console.log(name, clip.duration.toFixed(2), "s", (fs.statSync(`${SRC}/${name}.json`).size / 1e3).toFixed(0), "kB · R", f("RightHand"), "L", f("LeftHand"), "headFw", hf.x.toFixed(2), hf.z.toFixed(2));
}
