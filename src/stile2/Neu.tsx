// 4 neue Stilrichtungen OHNE 3D-Modelle: Figuren sind 2D-Gelenkpuppen (SVG), frei posierbar → viel mehr Gestik.
// Jede Richtung: Ganzkörper, Nahaufnahme, Palette, POV-Probebild (Ich-Hände + Nebenfigur ABEL).
import React from "react";
import { AbsoluteFill } from "remotion";

export type NeuId = "tusche" | "papier" | "flach" | "gouache";
export const NEU_IDS: NeuId[] = ["tusche", "papier", "flach", "gouache"];
export const NEU_VIEWS = ["figur", "gesicht", "palette", "pov"] as const;
export type NeuView = (typeof NEU_VIEWS)[number];

type S = {
  id: NeuId; name: string; sub: string;
  line: string | null; lw: number;       // Outline (Farbe, Dicke)
  shade: boolean; soft: number;          // 2. Ton; Weichzeichnung des Schattens
  rough: number; shadow: boolean;        // Kantenwackeln, Papier-Schlagschatten
  grain: number; vign: number;
  bg: string; bg2: string;
  skin: string; shirt: string; pants: string; hair: string; shoe: string; accent: string;
  wall: [string, string, string, string, string]; // links, hinten, rechts, Boden, Decke
  palette: { n: string; h: string }[];
  rules: string[];
};

export const NS: Record<NeuId, S> = {
  tusche: {
    id: "tusche", name: "A · Tusche-Cel", sub: "dicke dunkle Linie, flach, 2 Töne + Schraffur",
    line: "#17110f", lw: 7, shade: true, soft: 0, rough: 1.2, shadow: false, grain: 0.1, vign: 0.25,
    bg: "#efe6d4", bg2: "#e4d8c2", skin: "#dcb99c", shirt: "#8a3b30", pants: "#41443f", hair: "#2a211c", shoe: "#1d1a18", accent: "#b52330",
    wall: ["#a7aaa2", "#b9bbb2", "#8f938b", "#8a8c84", "#c9cbc2"],
    palette: [{ n: "Papier", h: "#efe6d4" }, { n: "Tusche", h: "#17110f" }, { n: "Beton", h: "#a7aaa2" }, { n: "Haut", h: "#dcb99c" }, { n: "Hemd", h: "#8a3b30" }, { n: "Blut-Rot", h: "#b52330" }],
    rules: ["Outline #17110f, 7 px (Figur), Gesicht ×0,6", "flach, genau 2 Töne, Schatten = Grundfarbe × 0,72", "Schraffur nur im Schatten, Papierkorn 10 %", "Rot nur für Gefahr (eine Akzentfarbe)"],
  },
  papier: {
    id: "papier", name: "B · Papier-Scherenschnitt", sub: "keine Linie, weißer Papierrand, Schlagschatten, Schichten",
    line: "#f6efe0", lw: 5, shade: true, soft: 0, rough: 3.2, shadow: true, grain: 0.2, vign: 0.2,
    bg: "#c9bda6", bg2: "#bdb09a", skin: "#c99a7a", shirt: "#9a4d3b", pants: "#4d5d55", hair: "#3a2e27", shoe: "#2b2622", accent: "#d9a441",
    wall: ["#8a9189", "#a3a89d", "#7a817a", "#6f746c", "#b4b8ad"],
    palette: [{ n: "Kraftpapier", h: "#c9bda6" }, { n: "Papierrand", h: "#f6efe0" }, { n: "Salbei", h: "#8a9189" }, { n: "Haut", h: "#c99a7a" }, { n: "Ziegel", h: "#9a4d3b" }, { n: "Senf", h: "#d9a441" }],
    rules: ["jedes Teil = Papierstück mit 5 px Rand #f6efe0", "weicher Schlagschatten (Versatz 6/8 px, 35 %)", "Kanten leicht ausgefranst (Rauschen 3,2)", "Papierkorn 20 %, Teile leicht versetzt"],
  },
  flach: {
    id: "flach", name: "C · Flach-Vektor", sub: "keine Linie, geometrisch, kräftige Paletten, 1 Schattenfläche",
    line: null, lw: 0, shade: true, soft: 0, rough: 0, shadow: false, grain: 0, vign: 0,
    bg: "#173d47", bg2: "#10303a", skin: "#f0b48a", shirt: "#e4572e", pants: "#2a4b55", hair: "#14181a", shoe: "#0e1d22", accent: "#f2c14e",
    wall: ["#2f6670", "#3c7c86", "#265560", "#1f4650", "#4a8c96"],
    palette: [{ n: "Tiefsee", h: "#173d47" }, { n: "Petrol", h: "#3c7c86" }, { n: "Haut", h: "#f0b48a" }, { n: "Orange", h: "#e4572e" }, { n: "Gelb", h: "#f2c14e" }, { n: "Nacht", h: "#14181a" }],
    rules: ["keine Outline, nur Flächen", "1 Schattenfläche = Grundfarbe × 0,82 (Kante hart)", "Formen aus Kreis, Kapsel, Trapez", "genau 1 Signalfarbe pro Bild (Orange/Gelb)"],
  },
  gouache: {
    id: "gouache", name: "D · Gouache-Noir", sub: "gemalt, weiche Kanten, dunkle Stimmung, Lichtkegel",
    line: null, lw: 0, shade: true, soft: 5, rough: 5, shadow: false, grain: 0.28, vign: 0.6,
    bg: "#171c1d", bg2: "#0f1314", skin: "#b88b6e", shirt: "#6b3a32", pants: "#2e3532", hair: "#1f1a17", shoe: "#12100f", accent: "#d8b45a",
    wall: ["#3a423f", "#4a524d", "#2f3735", "#2b312f", "#5a625c"],
    palette: [{ n: "Nachtgrün", h: "#171c1d" }, { n: "Beton", h: "#4a524d" }, { n: "Haut", h: "#b88b6e" }, { n: "Rost", h: "#6b3a32" }, { n: "Licht", h: "#d8b45a" }, { n: "Staub", h: "#8d948c" }],
    rules: ["keine Linie, Kanten mit Pinselrauschen 5", "Schatten weich (Blur 5), Vignette 60 %", "Korn 28 %, Licht warm #d8b45a gegen kaltes Grün", "Haut & Hemd entsättigt, nie reines Schwarz"],
  },
};

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mul = (h: string, k: number) => "#" + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0")).join("");
const rad = (d: number) => (d * Math.PI) / 180;
type P = [number, number];
const fk = (p: P, len: number, a: number): P => [p[0] + len * Math.sin(rad(a)), p[1] + len * Math.cos(rad(a))]; // 0° = nach unten, 90° = nach rechts

// ------------------------------------------------------------------ Pose
export type Pose = { lean: number; head: number; aL: [number, number]; aR: [number, number]; lL: [number, number]; lR: [number, number]; knife?: boolean; kRot?: number; facing?: 1 | -1 };
export const STAND: Pose = { lean: 172, head: 10, aL: [-52, -38], aR: [24, 44], lL: [-10, 6], lR: [9, -5], knife: true };
export const SIT: Pose = { lean: 176, head: 8, aL: [22, 70], aR: [18, 96], lL: [84, -84], lR: [96, -92], facing: 1 };

const D = { thigh: 190, shin: 185, torso: 215, uarm: 140, farm: 130, head: 50 };

// Kapsel (Gliedmaß): Outline unten, Fläche, Schattenstreifen
export const Cap: React.FC<{ a: P; b: P; w: number; c: string; s: S; k?: number }> = ({ a, b, w, c, s, k = 1 }) => (
  <g strokeLinecap="round">
    {s.line && <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={s.line} strokeWidth={w + 2 * s.lw * k} />}
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} />
    {s.shade && <line x1={a[0] + w * 0.24} y1={a[1]} x2={b[0] + w * 0.24} y2={b[1]} stroke={mul(c, s.id === "flach" ? 0.82 : 0.72)} strokeWidth={w * 0.5} filter={s.soft ? "url(#blur)" : undefined} />}
  </g>
);

const Poly: React.FC<{ pts: P[]; c: string; s: S; k?: number; sh?: boolean }> = ({ pts, c, s, k = 1, sh = true }) => {
  const d = "M" + pts.map((p) => p.join(",")).join("L") + "Z";
  return (
    <g strokeLinejoin="round">
      <path d={d} fill={c} stroke={s.line ?? "none"} strokeWidth={s.lw * 2 * k} />
      {s.shade && sh && <path d={d} fill={mul(c, s.id === "flach" ? 0.82 : 0.72)} clipPath="url(#rightHalf)" filter={s.soft ? "url(#blur)" : undefined} />}
      {s.line && <path d={d} fill="none" stroke={s.line} strokeWidth={s.lw * 0.0} />}
    </g>
  );
};

// Kopf: gaunt, eingefallene Wangen, Bart, wirres Haar (lokale Koordinaten, Kopfmitte = 0,0)
export type Variant = "abel" | "bald" | "long";
export const Head: React.FC<{ s: S; detail?: boolean; k?: number; tilt?: number; v?: Variant; mouth?: number }> = ({ s, detail, k = 1, tilt = 0, v = "abel", mouth = 0 }) => {
  const sk = s.skin, ln = s.line, lw = s.lw * k;
  const face = "M-44,-30 C-46,-62 -22,-78 0,-78 C24,-78 46,-62 44,-30 C44,-4 38,22 26,40 C16,54 8,60 0,60 C-8,60 -16,54 -26,40 C-38,22 -44,-4 -44,-30Z";
  const beard = "M-42,-4 C-40,22 -30,48 -14,58 C-6,64 6,64 14,58 C30,48 40,22 42,-4 C34,10 24,16 12,16 C6,10 -6,10 -12,16 C-24,16 -34,10 -42,-4Z";
  const hair = "M-50,-34 C-54,-74 -26,-92 2,-92 C32,-92 56,-74 50,-34 C46,-52 34,-60 20,-62 L26,-82 L10,-64 L2,-90 L-6,-64 L-22,-80 L-20,-58 C-36,-56 -46,-48 -50,-34Z";
  return (
    <g transform={`rotate(${tilt})`}>
      <g strokeLinejoin="round">
        <ellipse cx={-46} cy={-8} rx={9} ry={15} fill={sk} stroke={ln ?? "none"} strokeWidth={lw * 2} />
        <ellipse cx={46} cy={-8} rx={9} ry={15} fill={sk} stroke={ln ?? "none"} strokeWidth={lw * 2} />
        <path d={face} fill={sk} stroke={ln ?? "none"} strokeWidth={lw * 2} />
        {s.shade && <path d={face} fill={mul(sk, s.id === "flach" ? 0.82 : 0.72)} clipPath="url(#rightHalf)" filter={s.soft ? "url(#blur)" : undefined} />}
        {v === "long" && <path d="M-52,-40 C-62,0 -58,60 -40,110 L-20,60 L-24,-20Z M52,-40 C62,0 58,60 40,110 L20,60 L24,-20Z" fill={s.hair} />}
        {v === "abel" && <path d={beard} fill={mul(s.hair, 1.4)} stroke={ln ?? "none"} strokeWidth={lw * 1.4} />}
        {v === "bald" && <path d="M-44,-34 C-44,-70 -22,-80 0,-80 C22,-80 44,-70 44,-34 C34,-58 18,-66 0,-66 C-18,-66 -34,-58 -44,-34Z" fill={mul(s.skin, 0.8)} />}
        {v !== "bald" && <path d={hair} fill={s.hair} stroke={ln ?? "none"} strokeWidth={lw * 1.4} />}
      </g>
      {/* Wangenhöhlen */}
      <path d="M-32,-6 C-28,2 -26,10 -22,16" stroke={mul(sk, 0.62)} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.7} />
      <path d="M32,-6 C28,2 26,10 22,16" stroke={mul(sk, 0.62)} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.7} />
      {/* Augen: tiefe Höhlen */}
      {[-19, 19].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={-30} rx={12.5} ry={9} fill={mul(sk, 0.5)} />
          <ellipse cx={x} cy={-30} rx={7.5} ry={5.5} fill="#f1ece0" />
          <circle cx={x + (x < 0 ? 1.5 : -1.5)} cy={-29.5} r={3.4} fill="#16110f" />
          <circle cx={x + (x < 0 ? 2.5 : -0.5)} cy={-31} r={1} fill="#fff" />
          <path d={`M${x - 14},${-42} Q${x},${-52} ${x + 14},${-42 + (x < 0 ? -3 : 3)}`} stroke={s.hair} strokeWidth={5.5} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d="M-4,-24 C-8,-8 -10,0 -4,4 L4,4" stroke={mul(sk, 0.6)} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {mouth > 0.05 ? <ellipse cx={0} cy={26 + mouth * 3} rx={11} ry={3 + mouth * 9} fill="#1c0d0b" /> : <path d="M-14,26 Q0,22 14,26" stroke="#2a1512" strokeWidth={4.5} fill="none" strokeLinecap="round" />}
      {detail && (
        <g>
          {Array.from({ length: 26 }).map((_, i) => (
            <circle key={i} cx={-28 + ((i * 37) % 56)} cy={-6 + ((i * 53) % 54)} r={1.6} fill={mul(s.hair, 1.2)} opacity={0.45} />
          ))}
          <path d="M22,-56 L34,-34" stroke={s.accent} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
          <path d="M-40,-14 q-4,8 -2,16" stroke={mul(sk, 0.6)} strokeWidth={2.5} fill="none" />
        </g>
      )}
    </g>
  );
};

// Ganze Figur; Ursprung = Hüfte, y nach unten
export const Man: React.FC<{ s: S; pose: Pose; v?: Variant; mouth?: number }> = ({ s, pose, v = "abel", mouth = 0 }) => {
  const hip: P = [0, 0];
  const neck = fk(hip, D.torso, pose.lean);
  const sh: P = fk(hip, D.torso * 0.93, pose.lean);
  const headC = fk(neck, D.head + 26, pose.lean + pose.head * 0.3);
  const side = (sgn: number): P => { const a = rad(pose.lean + 90); return [Math.sin(a) * 38 * sgn * 0.45, Math.cos(a) * 38 * sgn * 0.45]; };
  const leg = (j: [number, number], off: number) => { const h: P = [off, 0]; const k = fk(h, D.thigh, j[0]); const f = fk(k, D.shin, j[1] + j[0]); return { h, k, f }; };
  const arm = (j: [number, number], off: number) => { const s0: P = [sh[0] + off, sh[1]]; const e = fk(s0, D.uarm, j[0]); const w = fk(e, D.farm, j[1] + j[0]); return { s0, e, w }; };
  const LL = leg(pose.lL, -16), LR = leg(pose.lR, 16), AL = arm(pose.aL, -34), AR = arm(pose.aR, 34);
  const foot = (f: P, c: string, dir: number) => <ellipse cx={f[0] + dir * 22} cy={f[1] + 8} rx={52} ry={19} fill={c} stroke={s.line ?? "none"} strokeWidth={s.lw * 2} />;
  const torso: P[] = [[sh[0] - 54, sh[1]], [sh[0] + 54, sh[1]], [hip[0] + 42, hip[1] + 8], [hip[0] - 42, hip[1] + 8]];
  void side; void neck;
  const hand = (w: P) => <circle cx={w[0]} cy={w[1]} r={20} fill={s.skin} stroke={s.line ?? "none"} strokeWidth={s.lw * 2} />;
  return (
    <g>
      <Cap a={AL.s0} b={AL.e} w={30} c={mul(s.shirt, 0.9)} s={s} /><Cap a={AL.e} b={AL.w} w={24} c={s.skin} s={s} />{hand(AL.w)}
      <Cap a={LL.h} b={LL.k} w={44} c={s.pants} s={s} /><Cap a={LL.k} b={LL.f} w={34} c={s.pants} s={s} />{foot(LL.f, s.shoe, 1)}
      <Cap a={LR.h} b={LR.k} w={44} c={s.pants} s={s} /><Cap a={LR.k} b={LR.f} w={34} c={s.pants} s={s} />{foot(LR.f, s.shoe, 1)}
      <Poly pts={torso} c={s.shirt} s={s} />
      {/* zerrissener Saum + Gurt */}
      <path d={`M${hip[0] - 36},${hip[1] + 8} l10,18 l10,-12 l10,20 l10,-14 l10,16 l10,-12 l6,10 L${hip[0] + 36},${hip[1] + 8}Z`} fill={s.shirt} stroke={s.line ?? "none"} strokeWidth={s.lw} strokeLinejoin="round" />
      <Cap a={sh} b={fk(sh, 14, pose.lean)} w={26} c={s.skin} s={s} k={0.7} />
      <g transform={`translate(${headC[0]} ${headC[1] + 6}) scale(1.2)`}><Head s={s} tilt={pose.head} k={0.5} v={v} mouth={mouth} /></g>
      <Cap a={AR.s0} b={AR.e} w={30} c={s.shirt} s={s} /><Cap a={AR.e} b={AR.w} w={24} c={s.skin} s={s} />{hand(AR.w)}
      {pose.knife && (
        <g transform={`translate(${AR.w[0]} ${AR.w[1]}) rotate(${pose.kRot ?? -28})`}>
          <rect x={-6} y={14} width={12} height={96} fill="#cfd3d4" stroke={s.line ?? "none"} strokeWidth={s.lw} strokeLinejoin="round" />
          <path d="M-6,110 L0,140 L6,110Z" fill="#cfd3d4" stroke={s.line ?? "none"} strokeWidth={s.lw} strokeLinejoin="round" />
          <rect x={-9} y={6} width={18} height={14} fill="#3a2a22" />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ Filter / Grundlagen
export const Defs: React.FC<{ s: S }> = ({ s }) => (
  <defs>
    <clipPath id="rightHalf"><rect x={2} y={-600} width={600} height={1800} /></clipPath>
    <filter id="blur"><feGaussianBlur stdDeviation={s.soft} /></filter>
    <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={s.rough} xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <filter id="paperShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="6" dy="9" stdDeviation="5" floodColor="#1a120c" floodOpacity="0.38" /></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" /><feColorMatrix type="saturate" values="0" /></filter>
    <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="1" /></radialGradient>
    <radialGradient id="cone" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff2c8" stopOpacity="0.85" /><stop offset="100%" stopColor="#fff2c8" stopOpacity="0" /></radialGradient>
  </defs>
);
const Post: React.FC<{ s: S; w?: number; h?: number }> = ({ s, w = 1920, h = 1080 }) => (
  <>
    {s.vign > 0 && <rect width={w} height={h} fill="url(#vig)" opacity={s.vign} />}
    {s.grain > 0 && <rect width={w} height={h} filter="url(#grain)" opacity={s.grain} style={{ mixBlendMode: "multiply" }} />}
  </>
);
const wrapFx = (s: S) => (s.rough > 0 ? "url(#rough)" : undefined);

const Label: React.FC<{ s: S; t: string; x?: number; y?: number; col?: string }> = ({ s, t, x = 70, y = 80, col }) => (
  <text x={x} y={y} fontFamily="Inter, Helvetica, Arial, sans-serif" fontSize={34} fontWeight={700} fill={col ?? (s.id === "flach" || s.id === "gouache" ? "#f1ece0" : "#2b241f")} opacity={0.9}>{t}</text>
);

// ------------------------------------------------------------------ Ansichten
const Figur: React.FC<{ s: S }> = ({ s }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080">
    <Defs s={s} />
    <rect width={1920} height={1080} fill={s.bg} />
    <rect y={850} width={1920} height={230} fill={s.bg2} />
    <ellipse cx={960} cy={868} rx={300} ry={26} fill="#000" opacity={s.id === "flach" ? 0.18 : 0.28} filter="url(#blur)" />
    <Label s={s} t={`${s.name} — Ganzkörper (ABEL)`} />
    <Label s={s} t={s.sub} y={122} col={s.id === "flach" || s.id === "gouache" ? "#b6c4c2" : "#6b5f52"} />
    <g filter={wrapFx(s)}>
      <g transform="translate(1160 470) scale(0.98)" filter={s.shadow ? "url(#paperShadow)" : undefined}><Man s={s} pose={STAND} /></g>
    </g>
    <Post s={s} />
  </svg>
);

const Gesicht: React.FC<{ s: S }> = ({ s }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080">
    <Defs s={s} />
    <rect width={1920} height={1080} fill={s.bg} />
    <Label s={s} t={`${s.name} — Nahaufnahme`} />
    <g filter={wrapFx(s)}>
      <g transform="translate(960 610) scale(6.0)" filter={s.shadow ? "url(#paperShadow)" : undefined}><Head s={s} detail k={0.55} tilt={-4} /></g>
    </g>
    <Post s={s} />
  </svg>
);

const Palette: React.FC<{ s: S }> = ({ s }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080">
    <Defs s={s} />
    <rect width={1920} height={1080} fill={s.bg} />
    <Label s={s} t={`${s.name} — Farbpalette & Regeln`} />
    {s.palette.map((p, i) => (
      <g key={p.h} transform={`translate(${70 + (i % 3) * 330} ${170 + Math.floor(i / 3) * 330})`}>
        <rect width={300} height={240} rx={s.id === "flach" ? 0 : 10} fill={p.h} stroke={s.line && s.id === "tusche" ? s.line : "#ffffff40"} strokeWidth={s.id === "tusche" ? 6 : 2} filter={s.shadow ? "url(#paperShadow)" : undefined} />
        <text y={278} x={4} fontFamily="Inter, Helvetica, Arial" fontSize={26} fontWeight={700} fill={s.id === "flach" || s.id === "gouache" ? "#f1ece0" : "#2b241f"}>{p.n}</text>
        <text y={306} x={4} fontFamily="Inter, Helvetica, Arial" fontSize={22} fill={s.id === "flach" || s.id === "gouache" ? "#9fb3b1" : "#6b5f52"}>{p.h}</text>
      </g>
    ))}
    <g transform="translate(1120 190)">
      {s.rules.map((r, i) => (
        <text key={i} y={i * 74 + 40} fontFamily="Inter, Helvetica, Arial" fontSize={29} fill={s.id === "flach" || s.id === "gouache" ? "#e6efed" : "#2b241f"}>{"• " + r}</text>
      ))}
    </g>
    <g transform="translate(1500 900) scale(0.5)" filter={wrapFx(s)}><Man s={s} pose={SIT} /></g>
    <Post s={s} />
  </svg>
);

// POV: Zelle von innen, Abel sitzt auf der Betonbank, Ich-Hände unten, Taschenlampe
const Pov: React.FC<{ s: S }> = ({ s }) => {
  const [wl, wb, wr, fl, ce] = s.wall;
  const ln = s.line ?? "none", lw = s.id === "tusche" ? 6 : 0;
  const poly = (pts: P[], c: string, extra?: React.ReactNode) => (
    <g>
      <path d={"M" + pts.map((p) => p.join(",")).join("L") + "Z"} fill={c} stroke={ln} strokeWidth={lw} strokeLinejoin="round" />
      {extra}
    </g>
  );
  const hatch = (x0: number, y0: number, x1: number, y1: number, n: number) =>
    s.id === "tusche" ? Array.from({ length: n }).map((_, i) => <line key={i} x1={x0 + ((x1 - x0) * i) / n} y1={y0} x2={x0 + ((x1 - x0) * i) / n - 40} y2={y1} stroke="#17110f" strokeWidth={2.2} opacity={0.35} />) : null;
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080">
      <Defs s={s} />
      <rect width={1920} height={1080} fill={s.bg2} />
      <g filter={wrapFx(s)}>
        {poly([[0, 0], [620, 250], [620, 760], [0, 1080]], wl, hatch(0, 100, 600, 900, 18))}
        {poly([[1920, 0], [1300, 250], [1300, 760], [1920, 1080]], wr, hatch(1320, 150, 1900, 900, 18))}
        {poly([[620, 250], [1300, 250], [1300, 760], [620, 760]], wb)}
        {poly([[0, 0], [1920, 0], [1300, 250], [620, 250]], ce)}
        {poly([[0, 1080], [1920, 1080], [1300, 760], [620, 760]], fl, hatch(100, 800, 1800, 1070, 24))}
        {/* Neonröhre */}
        <rect x={800} y={22} width={320} height={30} fill="#fffbe9" stroke={ln} strokeWidth={lw} />
        {/* 48 */}
        <text x={880} y={470} fontFamily="Inter, Helvetica, Arial" fontSize={150} fontWeight={900} fill={s.id === "flach" ? s.accent : "#b52330"} opacity={s.id === "gouache" ? 0.75 : 1}>48</text>
        {/* Bank + ABEL */}
        {poly([[640, 700], [1100, 700], [1100, 770], [640, 770]], mul(wb, 0.85))}
        {poly([[640, 770], [1100, 770], [1100, 800], [640, 800]], mul(wb, 0.6))}
        <g transform="translate(930 692) scale(0.46)" filter={s.shadow ? "url(#paperShadow)" : undefined}>
          <Man s={s} pose={SIT} />
        </g>
        {/* Lichtkegel */}
        <ellipse cx={880} cy={560} rx={330} ry={300} fill="url(#cone)" style={{ mixBlendMode: "screen" }} opacity={s.id === "gouache" ? 1 : 0.7} />
        {/* Ich-Hände */}
        <g filter={s.shadow ? "url(#paperShadow)" : undefined}>
          <Cap a={[1500, 1180]} b={[1350, 900]} w={120} c={s.skin} s={s} k={1.2} />
          <ellipse cx={1330} cy={880} rx={62} ry={68} fill={s.skin} stroke={ln} strokeWidth={lw * 2} />
          <rect x={1200} y={840} width={170} height={66} rx={14} fill="#2a2a2e" stroke={ln} strokeWidth={lw} transform="rotate(-24 1285 873)" />
          <Cap a={[300, 1180]} b={[470, 930]} w={110} c={s.skin} s={s} k={1.2} />
          <ellipse cx={490} cy={905} rx={56} ry={62} fill={s.skin} stroke={ln} strokeWidth={lw * 2} />
        </g>
      </g>
      <Post s={s} />
      <Label s={s} t={`${s.name} — POV-Probe`} x={70} y={70} col={"#f1ece0"} />
    </svg>
  );
};

export const NeuStill: React.FC<{ id: NeuId; view: NeuView }> = ({ id, view }) => {
  const s = NS[id];
  return (
    <AbsoluteFill>
      {view === "figur" && <Figur s={s} />}
      {view === "gesicht" && <Gesicht s={s} />}
      {view === "palette" && <Palette s={s} />}
      {view === "pov" && <Pov s={s} />}
    </AbsoluteFill>
  );
};
