// Vật liệu phòng giam (procedural, toon 2 tông): gạch bê tông cinder block, tường 2 tầng (sơn xanh xám dưới 1,1 m / xám lạnh trên),
// đường chỉ tối, vữa, vết bụi + nứt, AO góc, vết ố gỉ quanh đèn và quầng sáng vàng ấm. Chủ kênh 01.12.2026.
import * as THREE from "three";

const vert = /* glsl */ `
varying vec3 vW; varying vec3 vN;
void main(){
  vec4 w = modelMatrix * vec4(position,1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */ `
uniform vec3 uUpper, uLower, uTrim, uMortar, uSlab, uLampCol, uRust, uLight;
uniform float uY0, uOn, uCorner, uDark;
varying vec3 vW; varying vec3 vN;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return 0.5*vn(p) + 0.25*vn(p*2.1+3.0) + 0.125*vn(p*4.3+7.0) + 0.0625*vn(p*8.7+1.0); }
const float R = 3.4;
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
  vec3 P = vW - vec3(0.0, uY0, 0.0);
  vec3 col; float ao = 1.0;
  if (abs(N.y) < 0.7) {
    bool alongX = abs(N.x) > abs(N.z);
    float u = alongX ? P.z : P.x;
    float other = alongX ? R - abs(P.z) : R - abs(P.x);
    float h = P.y;
    float row = floor(h / 0.2);
    float uu = u + mod(row, 2.0) * 0.2;
    vec2 bid = vec2(floor(uu / 0.4), row);
    float bu = fract(uu / 0.4) * 0.4, bv = fract(h / 0.2) * 0.2;
    float m = min(min(bu, 0.4 - bu), min(bv, 0.2 - bv));
    float mortar = 1.0 - smoothstep(0.006, 0.015, m);
    bool lower = h < 1.1;
    vec3 base = lower ? uLower : uUpper;
    float tint = 0.9 + 0.2 * hash(bid);
    col = base * tint * (0.82 + 0.36 * fbm(vec2(u, h) * 3.0));
    if (!lower) {
      float streak = fbm(vec2(u * 5.0, h * 0.5));
      col *= mix(1.0, 0.74, smoothstep(0.55, 0.85, streak) * smoothstep(1.1, 2.7, h));
      float n = fbm(vec2(u, h) * 1.7 + 4.0);
      float crack = (1.0 - smoothstep(0.0, 0.012, abs(n - 0.5))) * smoothstep(0.55, 0.7, vn(vec2(u, h) * 0.5 + 9.0));
      col = mix(col, vec3(0.03), crack * 0.85);
    }
    col = mix(col, uMortar, mortar * (lower ? 0.55 : 1.0));
    col = mix(col, uTrim, 1.0 - smoothstep(0.02, 0.03, abs(h - 1.1)));
    col *= mix(vec3(0.72, 0.84, 0.8), vec3(1.0), smoothstep(0.0, 0.45, h));
    ao *= mix(0.5, 1.0, smoothstep(0.0, 0.7, clamp(other, 0.0, 9.0)));
    ao *= mix(0.55, 1.0, smoothstep(0.0, 0.5, clamp(h, 0.0, 9.0)));
    ao *= mix(0.55, 1.0, smoothstep(0.0, 0.5, clamp(3.0 - h, 0.0, 9.0)));
  } else {
    col = uSlab * (0.85 + 0.3 * fbm(P.xz * 2.5));
    col *= mix(1.0, 0.7, smoothstep(0.6, 0.85, fbm(P.xz * 0.9 + 2.0)));
    vec2 g = P.xz / 1.2;
    float e = min(min(fract(g.x), 1.0 - fract(g.x)), min(fract(g.y), 1.0 - fract(g.y))) * 1.2;
    col = mix(col, uMortar * 0.8, 1.0 - smoothstep(0.008, 0.02, e));
    float d = min(R - abs(P.x), R - abs(P.z));
    ao *= mix(0.5, 1.0, smoothstep(0.0, 0.9, clamp(d, 0.0, 9.0)));
    float dh = max(abs(P.x), abs(P.z)) - 1.15;
    ao *= mix(0.62, 1.0, smoothstep(0.0, 0.35, clamp(dh, 0.0, 9.0)));
    if (N.y < 0.0) col *= 0.88;
  }
  // đèn: ố gỉ quanh đèn + quầng sáng vàng ấm
  float glow = 0.0, rust = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 L = i == 0 ? vec3(1.5, 2.97, 2.9) : i == 1 ? vec3(-1.6, 2.97, -2.0)
           : i == 2 ? vec3(3.22, 2.78, 3.22) : i == 3 ? vec3(-3.22, 2.78, 3.22) : i == 4 ? vec3(3.22, 2.78, -3.22) : vec3(-3.22, 2.78, -3.22);
    float w = i < 2 ? 1.0 : uCorner;
    float d = length(vW - (L + vec3(0.0, uY0, 0.0)));
    glow += pow(1.0 - smoothstep(0.0, 3.4, d), 2.0) * w;
    rust += (1.0 - smoothstep(0.15, 1.0, d)) * w * (0.4 + 0.8 * fbm(vW.xz * 5.0 + vW.y * 3.0));
  }
  col = mix(col, uRust, clamp(rust, 0.0, 0.55));
  col *= ao;
  float h2 = dot(N, normalize(uLight)) * 0.5 + 0.5;
  col = mix(col * vec3(0.76, 0.8, 0.9), col, smoothstep(0.46, 0.5, h2));
  col *= mix(1.0, 0.38, uDark);
  col += col * uLampCol * glow * 2.4 * uOn;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const cache = new Map<number, THREE.ShaderMaterial>();
export const makeRoomMat = (k: number) => {
  let m = cache.get(k); if (m) return m;
  const c = (h: string) => new THREE.Color(h);
  m = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    uniforms: {
      uUpper: { value: c("#686E73") }, uLower: { value: c("#46524D") }, uTrim: { value: c("#252A28") }, uMortar: { value: c("#2C3033") },
      uSlab: { value: c("#5a6166") }, uLampCol: { value: c("#FFD27D") }, uRust: { value: c("#4a3a2c") },
      uLight: { value: new THREE.Vector3(-0.5, 0.75, 0.8).normalize() },
      uY0: { value: k * 3.4 }, uOn: { value: 1 }, uCorner: { value: k === 0 ? 1 : 0 }, uDark: { value: Math.min(1, Math.abs(k) / 6) * 0.85 },
    },
  });
  cache.set(k, m); return m;
};
