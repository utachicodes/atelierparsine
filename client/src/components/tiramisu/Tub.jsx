import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  animate, motion, useInView, useMotionValue, useMotionValueEvent, useSpring, useTransform,
} from 'motion/react';
import { rng, hashString } from '../../lib/random.js';
import { layerKind, cookieOf, drizzleOf } from './layerKinds.js';

// ---------------------------------------------------------------------------
// La barquette transparente vue de face, comme sur les photos de l'atelier :
// on voit les couches à travers le plastique, avec des bords irréguliers.
//
// `level`   (MotionValue 0 → n) : quantité versée. 2.4 = deux couches pleines,
//           la troisième en train d'être versée (jet, miettes qui tombent…).
// `explode` (MotionValue 0 → 1) : les couches se séparent pour être lues.
// ---------------------------------------------------------------------------

const CX = 160;
const TOP_HW = 112;        // demi-largeur au bord
const BOT_HW = 98;         // demi-largeur au fond (barquette évasée)
const RIM_RY = 13;         // ouverture vue légèrement de dessus
const DEPTH = 22;          // profondeur apparente du dessus d'une couche
const HEADROOM = 24;
const GAP = 40;
const PAD_TOP = 112;       // couvercle ouvert + départ du jet
const PAD_BOTTOM = 46;
const XS = Array.from({ length: 33 }, (_, k) => CX - 122 + (k / 32) * 244);

const THICK = { boudoir: 34, cream: 30, drizzle: 9, crumbs: 15, crunch: 18, topping: 16 };
const LIQUID = { cream: 1, drizzle: 1, topping: 0.6 };

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - (1 - t) ** 3;

// 1 tant que la couche i est la dernière versée, 0 ensuite (évite les étiquettes empilées).
function justPoured(l, i, n) {
  const shown = clamp01((l - i - 0.85) / 0.15);
  return i === n - 1 ? shown : shown * (1 - clamp01((l - i - 1.7) / 0.15));
}

function staggered(e, i, n) {
  const step = 0.055;
  return Math.max(0, (e - (n - 1 - i) * step) / (1 - Math.max(0, n - 1) * step));
}

// Profil irrégulier du dessus d'une couche (vagues + aspérités selon la matière).
function waveFor(kind, seed) {
  const r = rng(seed);
  const amp = { cream: 2.6, drizzle: 3, crumbs: 2.2, crunch: 2.4, topping: 3.4, boudoir: 1.8 }[kind] ?? 2;
  const jag = { crumbs: 1.6, crunch: 1.8, topping: 2 }[kind] ?? 0;
  const waves = [0, 1, 2].map((k) => ({ a: amp / (k + 1), f: 0.018 * (k + 1) + r() * 0.02, p: r() * 6.28 }));
  return XS.map((x) => {
    let y = waves.reduce((s, w) => s + w.a * Math.sin(x * w.f + w.p), 0);
    if (jag) y += (r() - 0.5) * jag * 2;
    if (kind === 'boudoir') y -= 2.6 * Math.abs(Math.sin(((x - CX + 122) / 244) * Math.PI * 3)); // 3 biscuits bombés
    return y;
  });
}

export function tubGeometry(steps, wide = false) {
  const n = steps.length;
  const kinds = steps.map((s) => layerKind(s.label));
  const thick = kinds.map((k) => THICK[k]);
  const sumT = thick.reduce((a, b) => a + b, 0);
  const half = (GAP * Math.max(0, n - 1)) / 2;
  const baseY = PAD_TOP + HEADROOM + sumT + half;
  const cupTop = baseY - sumT - HEADROOM;
  const H = baseY + half + PAD_BOTTOM;
  const cum = [];
  thick.reduce((a, t, i) => { cum[i] = a + t; return a + t; }, 0);
  const waves = steps.map((s, i) => waveFor(kinds[i], hashString(s.label) + i * 977));
  const full = (i) => (i < 0 ? XS.map(() => baseY) : XS.map((_, k) => baseY - cum[i] + waves[i][k]));
  const offset = (i) => -(i - (n - 1) / 2) * GAP;
  const bandMid = (i) => baseY - (cum[i] ?? 0) + thick[i] / 2;
  const levelY = (count) => (count <= 0 ? baseY : baseY - cum[count - 1]);
  return {
    n, kinds, thick, cum, waves, full, offset, baseY, cupTop, H, bandMid, levelY,
    VBW: wide ? 600 : 320, CX, TOP_HW,
  };
}

function fillOf(kind, level, i) {
  const f = level - i;
  if (kind === 'boudoir') return clamp01((f - 0.3) / 0.6);   // les biscuits tombent d'abord
  return easeOut(clamp01(f / 0.88));
}

// Bord supérieur d'une couche en cours de remplissage (avec un peu de clapotis).
function topEdge(g, i, level) {
  const kind = g.kinds[i];
  const fill = fillOf(kind, level, i);
  const prev = g.full(i - 1);
  const w = g.waves[i];
  const wPrev = i > 0 ? g.waves[i - 1] : XS.map(() => 0);
  const slosh = (LIQUID[kind] || 0) * 5 * (1 - fill) * (fill > 0 ? 1 : 0);
  const phase = (level - i) * 19;
  return XS.map((_, k) => prev[k] - g.thick[i] * fill + (w[k] - wPrev[k]) * fill + slosh * Math.sin(k * 0.8 + phase));
}

// Courbe lisse (Catmull-Rom) à travers les points.
function smooth(points, move = true) {
  let d = move ? `M ${points[0][0]} ${points[0][1]}` : `L ${points[0][0]} ${points[0][1]}`;
  for (let k = 0; k < points.length - 1; k += 1) {
    const p0 = points[k - 1] || points[k];
    const p1 = points[k];
    const p2 = points[k + 1];
    const p3 = points[k + 2] || p2;
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function bandPath(top, bottom) {
  const t = XS.map((x, k) => [x, top[k]]);
  const b = XS.map((x, k) => [x, bottom[k]]).reverse();
  return `${smooth(t)} L ${b[0][0]} ${b[0][1]} ${smooth(b, false).slice(1)} Z`;
}

// Dessus d'une couche vu par l'ouverture : bord avant irrégulier, bord arrière plus calme.
function facePath(front) {
  const mean = front.reduce((a, b) => a + b, 0) / front.length;
  const f = XS.map((x, k) => [x, front[k]]);
  const back = XS.map((x, k) => [x, mean - DEPTH + (front[k] - mean) * 0.35]).reverse();
  return `${smooth(f)} L ${back[0][0]} ${back[0][1]} ${smooth(back, false).slice(1)} Z`;
}

function halfWidthAt(g, y) {
  const t = clamp01((g.baseY - y) / (g.baseY - g.cupTop));
  return BOT_HW + (TOP_HW - BOT_HW) * t;
}

function interiorPath(g) {
  const r = 16;
  const top = g.cupTop - DEPTH - 6;
  return `M ${CX - TOP_HW - 2} ${top} L ${CX - BOT_HW} ${g.baseY - r} Q ${CX - BOT_HW} ${g.baseY} ${CX - BOT_HW + r} ${g.baseY}
    L ${CX + BOT_HW - r} ${g.baseY} Q ${CX + BOT_HW} ${g.baseY} ${CX + BOT_HW} ${g.baseY - r} L ${CX + TOP_HW + 2} ${top} Z`;
}

// ---------------------------------------------------------------------------

export default function Tub({
  steps = [],
  level,
  explode,
  active = -1,
  setActive,
  showLabels = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const fallbackLevel = useMotionValue(steps.length);
  const fallbackExplode = useMotionValue(0);
  const lv = level || fallbackLevel;
  const ex = explode || fallbackExplode;
  const g = useMemo(() => tubGeometry(steps, showLabels), [steps, showLabels]);

  const cupOpacity = useTransform(ex, [0, 0.25], [1, 0]);
  const cupY = useTransform(ex, [0, 0.4], [0, -14]);
  const groundY = useTransform(ex, (v) => g.offset(0) * staggered(v, 0, g.n));

  if (!steps.length) return null;
  const clip = `clip-${uid}`;
  const rimL = CX - TOP_HW;
  const rimR = CX + TOP_HW;

  return (
    <div className={`tub ${active >= 0 ? 'has-active' : ''} ${className}`} style={{ aspectRatio: `${g.VBW} / ${g.H}` }}>
      <svg viewBox={`0 0 ${g.VBW} ${g.H}`} role="img" aria-label="Tiramisu dans sa barquette">
        <defs>
          <clipPath id={clip}><path d={interiorPath(g)} /></clipPath>
          <linearGradient id={`wall-${uid}`} x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".55" />
            <stop offset=".06" stopColor="#fff" stopOpacity=".08" />
            <stop offset=".12" stopColor="#fff" stopOpacity=".36" />
            <stop offset=".18" stopColor="#fff" stopOpacity=".04" />
            <stop offset=".86" stopColor="#fff" stopOpacity=".04" />
            <stop offset=".94" stopColor="#fff" stopOpacity=".32" />
            <stop offset="1" stopColor="#fff" stopOpacity=".12" />
          </linearGradient>
          <linearGradient id={`depth-${uid}`} x1="0" x2="1">
            <stop offset="0" stopColor="#2b1418" stopOpacity=".2" />
            <stop offset=".2" stopColor="#2b1418" stopOpacity="0" />
            <stop offset=".8" stopColor="#2b1418" stopOpacity="0" />
            <stop offset="1" stopColor="#2b1418" stopOpacity=".24" />
          </linearGradient>
          <radialGradient id={`ground-${uid}`} cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#2a1215" stopOpacity=".3" />
            <stop offset="1" stopColor="#2a1215" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`cast-${uid}`} cx=".5" cy=".7" r=".6">
            <stop offset="0" stopColor="#1d0a0d" stopOpacity=".5" />
            <stop offset="1" stopColor="#1d0a0d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <motion.ellipse cx={CX} cy={g.baseY + 8} rx={TOP_HW * 1.25} ry="16" fill={`url(#ground-${uid})`} style={{ y: groundY }} />

        {/* Couvercle ouvert (charnière à l'arrière) et paroi du fond */}
        <motion.g style={{ opacity: cupOpacity, y: cupY }} pointerEvents="none">
          <path
            d={`M ${rimL + 6} ${g.cupTop - RIM_RY} L ${rimL + 18} ${g.cupTop - RIM_RY - 74} Q ${rimL + 20} ${g.cupTop - RIM_RY - 84} ${rimL + 32} ${g.cupTop - RIM_RY - 84}
              L ${rimR - 32} ${g.cupTop - RIM_RY - 84} Q ${rimR - 20} ${g.cupTop - RIM_RY - 84} ${rimR - 18} ${g.cupTop - RIM_RY - 74} L ${rimR - 6} ${g.cupTop - RIM_RY} Z`}
            fill="#fff" fillOpacity=".2" stroke="#fff" strokeOpacity=".8" strokeWidth="1.4"
          />
          <path
            d={`M ${rimL + 22} ${g.cupTop - RIM_RY - 8} L ${rimL + 30} ${g.cupTop - RIM_RY - 70} L ${rimR - 30} ${g.cupTop - RIM_RY - 70} L ${rimR - 22} ${g.cupTop - RIM_RY - 8}`}
            fill="none" stroke="#5C1A24" strokeOpacity=".1" strokeWidth="1"
          />
          <path d={interiorPath(g)} fill="#fff" fillOpacity=".22" />
          <path
            d={`M ${rimL} ${g.cupTop} Q ${rimL} ${g.cupTop - RIM_RY} ${rimL + 22} ${g.cupTop - RIM_RY} L ${rimR - 22} ${g.cupTop - RIM_RY} Q ${rimR} ${g.cupTop - RIM_RY} ${rimR} ${g.cupTop}`}
            fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.6"
          />
        </motion.g>

        {steps.map((step, i) => (
          <Band
            key={`${step.label}-${i}`}
            step={step}
            i={i}
            g={g}
            lv={lv}
            ex={ex}
            uid={uid}
            clip={clip}
            active={active === i}
            setActive={setActive}
            showLabels={showLabels}
          />
        ))}

        <Pour g={g} steps={steps} lv={lv} />

        {/* Paroi avant : plastique, reflets verticaux, bord roulé */}
        <motion.g style={{ opacity: cupOpacity, y: cupY }} pointerEvents="none">
          <path d={interiorPath(g)} fill={`url(#depth-${uid})`} />
          <path d={interiorPath(g)} fill={`url(#wall-${uid})`} stroke="#5C1A24" strokeOpacity=".16" strokeWidth="1.2" />
          <path
            d={`M ${rimL} ${g.cupTop} Q ${rimL} ${g.cupTop + RIM_RY} ${rimL + 22} ${g.cupTop + RIM_RY} L ${rimR - 22} ${g.cupTop + RIM_RY} Q ${rimR} ${g.cupTop + RIM_RY} ${rimR} ${g.cupTop}`}
            fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth="3.2" strokeLinecap="round"
          />
          <path d={`M ${rimL - 4} ${g.cupTop} L ${rimR + 4} ${g.cupTop}`} stroke="#fff" strokeOpacity=".5" strokeWidth="1" />
        </motion.g>
      </svg>

      {showLabels && steps.map((step, i) => (
        <Label key={i} step={step} i={i} g={g} lv={lv} ex={ex} active={active === i} setActive={setActive} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------

function useBandY(g, i, ex, active) {
  const lift = useSpring(0, { stiffness: 300, damping: 22 });
  useEffect(() => { lift.set(active ? -8 : 0); }, [active, lift]);
  const base = useTransform(ex, (v) => g.offset(i) * staggered(v, i, g.n));
  return useTransform([base, lift], ([b, l]) => b + l);
}

function Band({ step, i, g, lv, ex, uid, clip, active, setActive, showLabels }) {
  const kind = g.kinds[i];
  const y = useBandY(g, i, ex, active);

  // Posé à la main : chaque couche dérive un peu quand on les sépare.
  const jit = useMemo(() => {
    const r = rng(hashString(step.label) + i * 131);
    return { drift: r() - 0.5, rot: r() - 0.5 };
  }, [step.label, i]);
  const x = useTransform(ex, (v) => jit.drift * 18 * Math.min(1.1, staggered(v, i, g.n)));
  const rotate = useTransform(ex, (v) => jit.rot * 2.6 * Math.min(1.1, staggered(v, i, g.n)));

  const front = useTransform(lv, (l) => bandPath(topEdge(g, i, l), g.full(i - 1)));
  const face = useTransform(lv, (l) => facePath(topEdge(g, i, l)));
  const shown = useTransform(lv, (l) => (l - i > 0.001 ? 1 : 0));
  const lineDraw = useTransform([lv, ex], ([l, e]) => Math.max(justPoured(l, i, g.n), clamp01((staggered(e, i, g.n) - 0.5) / 0.5)));

  // Ombre de la couche du dessus quand elles commencent à se séparer.
  const cast = useTransform(ex, (v) => {
    if (i === g.n - 1) return 0;
    const d = g.offset(i) * staggered(v, i, g.n) - g.offset(i + 1) * staggered(v, i + 1, g.n);
    return d <= 0.5 ? 0 : 0.8 * Math.max(0, 1 - d / 60);
  });

  const hover = setActive ? {
    onMouseEnter: () => setActive(i),
    onMouseLeave: () => setActive(-1),
    onClick: () => setActive(i),
  } : {};
  const bandClip = `band-${uid}-${i}`;
  const faceClip = `face-${uid}-${i}`;
  const midY = g.bandMid(i);

  return (
    <motion.g style={{ y, x, rotate, opacity: shown }} className={`tub-band ${active ? 'is-active' : ''}`} {...hover}>
      <g clipPath={`url(#${clip})`}>
        <clipPath id={faceClip}><motion.path d={face} /></clipPath>
        <clipPath id={bandClip}><motion.path d={front} /></clipPath>

        {/* Dessus, vu par l'ouverture */}
        <motion.path d={face} fill={topColor(kind, step)} />
        <g clipPath={`url(#${faceClip})`}>
          <FaceDetail kind={kind} step={step} g={g} i={i} />
        </g>
        <motion.path d={face} fill={`url(#cast-${uid})`} style={{ opacity: cast }} />

        {/* Face avant, vue à travers le plastique */}
        <motion.path d={front} fill={frontColor(kind, step)} />
        <g clipPath={`url(#${bandClip})`}>
          <FrontDetail kind={kind} step={step} g={g} i={i} />
        </g>
        <motion.path d={front} fill="none" stroke="#2b1418" strokeOpacity=".1" strokeWidth=".8" />
      </g>

      {showLabels && (
        <g pointerEvents="none">
          <circle cx={CX + TOP_HW * 0.55} cy={midY} r="3" fill="#5C1A24" stroke="#fff" strokeWidth="1.2" />
          <motion.path
            d={`M ${CX + TOP_HW * 0.55} ${midY} L ${CX + TOP_HW + 92} ${midY}`}
            fill="none" stroke="#5C1A24" strokeWidth="1"
            style={{ pathLength: lineDraw, opacity: lineDraw }}
          />
        </g>
      )}
    </motion.g>
  );
}

function Label({ step, i, g, lv, ex, active, setActive }) {
  const y = useBandY(g, i, ex, active);
  const reveal = useTransform([lv, ex], ([l, e]) => Math.max(justPoured(l, i, g.n), clamp01((staggered(e, i, g.n) - 0.6) / 0.4)));
  const top = useTransform(y, (v) => `${((g.bandMid(i) + v) / g.H) * 100}%`);
  const x = useTransform(reveal, [0, 1], [12, 0]);
  return (
    <motion.button
      type="button"
      className={`stack-label ${active ? 'is-active' : ''}`}
      style={{ top, left: `${((CX + TOP_HW + 98) / g.VBW) * 100}%`, opacity: reveal, x }}
      onMouseEnter={() => setActive?.(i)}
      onMouseLeave={() => setActive?.(-1)}
      onFocus={() => setActive?.(i)}
      onBlur={() => setActive?.(-1)}
    >
      <span className="stack-label-index">{String(i + 1).padStart(2, '0')}</span>
      <span className="stack-label-text">
        <strong>{step.label}</strong>
        {step.detail && <small>{step.detail}</small>}
      </span>
    </motion.button>
  );
}

// ----------------------------------------------------------- Couleurs

function frontColor(kind, step) {
  switch (kind) {
    case 'cream': case 'topping': return '#F5EEE2';
    case 'boudoir': return '#B98450';
    default: return step.color;
  }
}

function topColor(kind, step) {
  switch (kind) {
    case 'cream': case 'topping': return '#FAF5EC';
    case 'boudoir': return '#7E4F26';
    default: return shadeHex(step.color, 0.06);
  }
}

// ------------------------------------------------- Détails dessinés à la main
// Générés une fois (graine fixe) et découpés par la forme animée de la couche :
// quand le niveau monte, la matière se révèle au lieu de "glisser".

const FrontDetail = memo(({ kind, step, g, i }) => {
  const top = g.baseY - g.cum[i] - 8;
  const bottom = g.baseY - (g.cum[i - 1] ?? 0) + 6;
  const h = bottom - top;
  const r = rng(hashString(step.label) * 7 + i);
  const L = CX - TOP_HW - 4;
  const W = TOP_HW * 2 + 8;

  if (kind === 'boudoir') {
    // Trois biscuits coupés : mie alvéolée, imbibée de café vers le bas.
    const pores = Array.from({ length: 90 }, () => ({ x: L + r() * W, y: top + r() * h, s: 0.6 + r() * 1.6 }));
    return (
      <g>
        <rect x={L} y={top + h * 0.5} width={W} height={h * 0.6} fill="#7A4A22" opacity=".45" />
        <rect x={L} y={top + h * 0.75} width={W} height={h * 0.4} fill="#5E3518" opacity=".4" />
        {[1, 2].map((k) => (
          <path key={k} d={`M ${L + (W * k) / 3 + (r() - 0.5) * 6} ${top} q ${(r() - 0.5) * 4} ${h / 2} 0 ${h}`} stroke="#5E3518" strokeOpacity=".5" strokeWidth="2" fill="none" />
        ))}
        {pores.map((p, k) => <ellipse key={k} cx={p.x} cy={p.y} rx={p.s} ry={p.s * 0.7} fill="#4E2C12" opacity={0.25 + r() * 0.3} />)}
      </g>
    );
  }
  if (kind === 'cream' || kind === 'topping') {
    const streaks = Array.from({ length: 9 }, () => ({ y: top + r() * h, x: L + r() * W * 0.7, w: 30 + r() * 80 }));
    const bits = kind === 'topping' ? crumbBits(r, L, W, top, h * 0.45, 70, step) : [];
    return (
      <g>
        {streaks.map((s, k) => <path key={k} d={`M ${s.x} ${s.y} q ${s.w / 2} ${(r() - 0.5) * 4} ${s.w} 0`} stroke="#E2D4BF" strokeOpacity=".35" strokeWidth="1" fill="none" strokeLinecap="round" />)}
        <rect x={L} y={bottom - 6} width={W} height="6" fill="#E6D8C3" opacity=".6" />
        {bits}
      </g>
    );
  }
  if (kind === 'crumbs' || kind === 'crunch') {
    return <g>{crumbBits(r, L, W, top, h, kind === 'crunch' ? 150 : 190, step, kind === 'crunch')}</g>;
  }
  if (kind === 'drizzle') {
    return <path d={`M ${L} ${top + h * 0.45} Q ${CX} ${top + h * 0.2} ${L + W} ${top + h * 0.5}`} stroke="#fff" strokeOpacity=".3" strokeWidth="1.6" fill="none" />;
  }
  return null;
});

const FaceDetail = memo(({ kind, step, g, i }) => {
  const front = g.full(i);
  const mean = front.reduce((a, b) => a + b, 0) / front.length;
  const top = mean - DEPTH - 6;
  const h = DEPTH + 14;
  const r = rng(hashString(step.label) * 3 + i);
  const L = CX - TOP_HW;
  const W = TOP_HW * 2;

  if (kind === 'boudoir') {
    return (
      <g>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={L + 6 + (k * (W - 12)) / 3} y={top + 2} width={(W - 12) / 3 - 4} height={h} rx="11"
            fill="#C38C52" stroke="#6E4120" strokeOpacity=".4" />
        ))}
        {Array.from({ length: 60 }, (_, k) => <circle key={k} cx={L + r() * W} cy={top + r() * h} r={0.6 + r() * 0.8} fill="#F6E5C4" opacity=".7" />)}
      </g>
    );
  }
  if (kind === 'cream') {
    return (
      <g>
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M ${L + 10 + r() * 30} ${top + 8 + k * 7} q ${W * 0.4} ${-6 + r() * 8} ${W * 0.8} ${r() * 4}`} stroke="#E3D4BC" strokeOpacity=".7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        ))}
      </g>
    );
  }
  if (kind === 'drizzle') {
    const pts = Array.from({ length: 9 }, (_, k) => `${L + (k / 8) * W} ${top + (k % 2 ? h * 0.75 : h * 0.3)}`);
    return (
      <g>
        <path d={`M ${pts.join(' L ')}`} stroke={shadeHex(step.color, -0.3)} strokeWidth="5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M ${pts.join(' L ')}`} stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" fill="none" transform="translate(-1 -1.5)" />
      </g>
    );
  }
  if (kind === 'crumbs' || kind === 'crunch') {
    return <g>{crumbBits(r, L, W, top, h, 120, step, kind === 'crunch')}</g>;
  }
  if (kind === 'topping') {
    const drizzle = drizzleOf(step.label);
    const cookie = cookieOf(step.label);
    // Éclats surtout sur les bords, crème au centre.
    const edges = [];
    for (let k = 0; k < 170; k += 1) {
      const x = L + r() * W;
      const y = top + r() * h;
      const centre = Math.abs(x - CX) / (W / 2);
      if (centre < 0.55 && r() > 0.25) continue;
      edges.push({ x, y, s: 1.5 + r() * 3.5, v: r(), a: r() * 180 });
    }
    return (
      <g>
        {drizzle && (
          <path
            d={`M ${L + 10} ${top + h * 0.4} q ${W * 0.12} ${-h * 0.4} ${W * 0.25} 0 t ${W * 0.25} 0 t ${W * 0.25} 0`}
            stroke={drizzle} strokeWidth="3.5" fill="none" strokeLinecap="round"
          />
        )}
        {edges.map((c, k) => (
          <rect key={k} x={c.x} y={c.y} width={c.s} height={c.s * 0.8} rx="0.8" transform={`rotate(${c.a} ${c.x} ${c.y})`}
            fill={shadeHex(step.color, (c.v - 0.5) * 0.5)} />
        ))}
        {cookie === 'oreo' && (
          <g>
            <ellipse cx={CX} cy={top + h * 0.6 + 4} rx="30" ry="9" fill="#141011" />
            <ellipse cx={CX} cy={top + h * 0.6} rx="30" ry="9" fill="#2B2426" />
            <ellipse cx={CX} cy={top + h * 0.6} rx="24" ry="7" fill="none" stroke="#3F3639" strokeWidth="1.5" />
            <ellipse cx={CX} cy={top + h * 0.6} rx="11" ry="3.2" fill="none" stroke="#3F3639" strokeWidth="1.2" />
          </g>
        )}
        {cookie === 'speculoos' && (
          <g>
            <path d={`M ${CX - 30} ${top + h * 0.45 + 5} L ${CX + 26} ${top + h * 0.35 + 5} L ${CX + 32} ${top + h * 0.8 + 5} L ${CX - 24} ${top + h * 0.9 + 5} Z`} fill="#7C451B" />
            <path d={`M ${CX - 30} ${top + h * 0.45} L ${CX + 26} ${top + h * 0.35} L ${CX + 32} ${top + h * 0.8} L ${CX - 24} ${top + h * 0.9} Z`} fill="#B36F33" stroke="#8A5022" strokeWidth="1.2" strokeLinejoin="round" />
            <path d={`M ${CX - 20} ${top + h * 0.52} L ${CX + 18} ${top + h * 0.45} M ${CX - 18} ${top + h * 0.68} L ${CX + 22} ${top + h * 0.62}`} stroke="#8A5022" strokeWidth="1.4" />
          </g>
        )}
      </g>
    );
  }
  return null;
});

// Petits morceaux irréguliers (éclats de biscuit ou lamelles de feuilletine).
function crumbBits(r, L, W, top, h, count, step, flakes = false) {
  const oreo = /oreo/i.test(step.label);
  return Array.from({ length: count }, (_, k) => {
    const x = L + r() * W;
    const y = top + r() * h;
    const v = r();
    if (flakes) {
      return <rect key={k} x={x} y={y} width={3 + v * 7} height={1.2 + r() * 1.6} rx=".6" transform={`rotate(${(r() - 0.5) * 70} ${x} ${y})`} fill={v > 0.45 ? '#D9A55E' : '#5D3B26'} />;
    }
    const s = 1.4 + r() * 3.2;
    const pts = Array.from({ length: 5 }, (_, j) => {
      const a = (j / 5) * Math.PI * 2 + r() * 0.8;
      return `${(x + Math.cos(a) * s).toFixed(1)},${(y + Math.sin(a) * s * 0.8).toFixed(1)}`;
    }).join(' ');
    const fill = oreo && v > 0.9 ? '#EDE5D8' : shadeHex(step.color, (v - 0.5) * 0.55);
    return <polygon key={k} points={pts} fill={fill} />;
  });
}

// ---------------------------------------------------------------- Versement
// Le jet (crème, filet) ou la pluie (éclats, feuilletine, boudoirs) qui
// remplit la couche en cours. Tout dépend du niveau : rejouable et pilotable au scroll.

function Pour({ g, steps, lv }) {
  const [l, setL] = useState(lv.get());
  useMotionValueEvent(lv, 'change', setL);
  const i = Math.floor(l);
  const f = l - i;
  if (i >= steps.length || f <= 0.001 || f >= 0.999) return null;

  const kind = g.kinds[i];
  const step = steps[i];
  const surface = topEdge(g, i, l);
  const surfaceMid = surface[16];
  const startY = g.cupTop - 70;

  if (kind === 'cream' || kind === 'drizzle' || (kind === 'topping' && drizzleOf(step.label) && f < 0.35)) {
    const thin = kind !== 'cream';
    const color = kind === 'cream' ? '#F7F1E6' : kind === 'topping' ? drizzleOf(step.label) : step.color;
    // Le jet balaie la barquette ; il s'amincit puis se détache à la fin.
    const sweep = thin ? Math.sin(f * 14) * 70 : Math.sin(f * 5) * 26;
    const xBottom = CX + sweep;
    const k = Math.round(((xBottom - XS[0]) / (XS[32] - XS[0])) * 32);
    const yBottom = surface[Math.max(0, Math.min(32, k))];
    const end = clamp01((f - 0.72) / 0.22);
    const yTop = startY + (yBottom - startY) * end;
    const w = (thin ? 3.2 : 15) * (1 - end * 0.6);
    const mid = (yTop + yBottom) / 2;
    return (
      <g pointerEvents="none">
        <path
          d={`M ${CX - w / 2} ${yTop} C ${CX - w / 2} ${mid}, ${xBottom - w * 0.7} ${mid}, ${xBottom - w * 0.7} ${yBottom}
             L ${xBottom + w * 0.7} ${yBottom} C ${xBottom + w * 0.7} ${mid}, ${CX + w / 2} ${mid}, ${CX + w / 2} ${yTop} Z`}
          fill={color}
          stroke={thin ? 'none' : '#D9C7AC'} strokeWidth="1"
        />
        {!thin && <path d={`M ${CX - w * 0.15} ${yTop} C ${CX - w * 0.15} ${mid}, ${xBottom - w * 0.25} ${mid}, ${xBottom - w * 0.25} ${yBottom}`} stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" />}
        <Nozzle x={CX} y={startY} thin={thin} color={color} lift={end} />
        {/* Petite flaque qui s'étale à l'impact */}
        <ellipse cx={xBottom} cy={yBottom} rx={thin ? 6 : 22 * (1 - end)} ry={thin ? 2 : 5 * (1 - end)} fill={color} />
      </g>
    );
  }

  if (kind === 'boudoir') {
    // Trois boudoirs lâchés l'un après l'autre : chute, rotation, rebond.
    return (
      <g pointerEvents="none">
        {[0, 1, 2].map((k) => {
          const t = clamp01((f - k * 0.12) / 0.38);
          if (t <= 0 || f > 0.92) return null;
          const xPos = CX - TOP_HW + 18 + (k * (TOP_HW * 2 - 36)) / 3 + (TOP_HW * 2 - 36) / 6;
          const yEnd = g.full(i - 1)[16] - 18;
          const yPos = startY + (yEnd - startY) * t * t;
          const rot = (1 - t) * (k % 2 ? 28 : -22);
          return (
            <g key={k} transform={`translate(${xPos} ${yPos}) rotate(${rot})`}>
              <rect x="-30" y="-9" width="60" height="18" rx="9" fill="#D7A766" stroke="#8C5A2B" strokeOpacity=".6" />
              {[-18, -6, 6, 18].map((d) => <circle key={d} cx={d} cy={-3} r="1" fill="#FFF1D6" />)}
            </g>
          );
        })}
      </g>
    );
  }

  // Éclats, feuilletine, finition : une pluie de morceaux qui s'accumulent.
  const r = rng(hashString(step.label) + 4242);
  const flakes = kind === 'crunch';
  const pieces = Array.from({ length: 70 }, () => ({
    s: r() * 0.7, x: CX - TOP_HW + 10 + r() * (TOP_HW * 2 - 20), dx: (r() - 0.5) * 20, size: 1.5 + r() * 3, v: r(), a: r() * 360,
  }));
  return (
    <g pointerEvents="none">
      {pieces.map((p, k) => {
        const t = (f - p.s) / 0.28;
        if (t <= 0 || t >= 1) return null;
        const y = startY + (surfaceMid - startY) * t * t;
        const x = p.x + p.dx * t;
        const fill = shadeHex(kind === 'topping' ? step.color : step.color, (p.v - 0.5) * 0.5);
        return flakes
          ? <rect key={k} x={x} y={y} width={p.size * 2.2} height={p.size * 0.6} transform={`rotate(${p.a + t * 200} ${x} ${y})`} fill={p.v > 0.45 ? '#D9A55E' : '#5D3B26'} />
          : <rect key={k} x={x} y={y} width={p.size} height={p.size * 0.85} rx=".7" transform={`rotate(${p.a + t * 140} ${x} ${y})`} fill={fill} />;
      })}
    </g>
  );
}

// Poche à douille (crème) ou flacon souple (filet), tenus au-dessus de la barquette.
function Nozzle({ x, y, thin, color, lift }) {
  const up = lift * 40;
  if (thin) {
    return (
      <g transform={`translate(${x} ${y - up}) scale(.72)`} opacity={1 - lift}>
        <path d="M -3 0 L -7 -16 L -22 -22 L -22 -96 Q -22 -104 -14 -104 L 14 -104 Q 22 -104 22 -96 L 22 -22 L 7 -16 L 3 0 Z" fill="#F3EEE6" stroke="#2b1418" strokeOpacity=".18" />
        <path d="M -16 -30 L -16 -92" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
        <rect x="-22" y="-74" width="44" height="26" fill={color} opacity=".85" />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y - up}) rotate(${-6 + lift * 10}) scale(.72)`} opacity={1 - lift}>
      {/* Poche transparente, crème visible dedans, plis à la main */}
      <path d="M -9 -14 C -40 -40 -58 -80 -54 -130 L 54 -130 C 58 -80 40 -40 9 -14 Z" fill="#fff" fillOpacity=".55" stroke="#2b1418" strokeOpacity=".16" />
      <path d="M -8 -18 C -34 -42 -46 -74 -44 -110 L 44 -110 C 46 -74 34 -42 8 -18 Z" fill="#F7F1E6" />
      <path d="M -30 -100 C -26 -70 -18 -48 -6 -30 M 18 -96 C 16 -72 10 -52 4 -36" stroke="#DCCBB2" strokeWidth="1.4" fill="none" />
      <path d="M -40 -122 C -38 -90 -30 -60 -14 -34" stroke="#fff" strokeOpacity=".9" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* Douille cannelée en métal */}
      <path d="M -10 -16 L -7 2 L 7 2 L 10 -16 Z" fill="#BDB6AE" stroke="#7C736B" strokeWidth=".8" />
      <path d="M -4 -14 L -3 1 M 0 -15 L 0 2 M 4 -14 L 3 1" stroke="#8C847C" strokeWidth=".7" />
    </g>
  );
}

// ------------------------------------------------------------ Barquette vivante
// Jamais figée. `loop` : versée couche par couche, ouverte, puis vidée et reprise.
// `hover` : pleine, s'ouvre quand on la survole.
const pause = (ms) => new Promise((res) => setTimeout(res, ms));

export function LiveTub({ steps, mode = 'hover', showLabels = false, className = '' }) {
  const ref = useRef(null);
  const n = steps.length;
  const level = useMotionValue(mode === 'hover' ? n : 0);
  const explode = useMotionValue(0);
  const inView = useInView(ref, { margin: '-10% 0px' });

  useEffect(() => {
    if (!inView || mode !== 'loop') return undefined;
    let alive = true;
    (async () => {
      while (alive) {
        level.set(0);
        explode.set(0);
        await animate(level, n, { duration: n * 1.05, ease: 'linear' });
        await pause(900);
        if (!alive) break;
        await animate(explode, 0.85, { type: 'spring', stiffness: 38, damping: 11 });
        await pause(2000);
        if (!alive) break;
        await animate(explode, 0, { type: 'spring', stiffness: 55, damping: 15 });
        await pause(1400);
      }
    })();
    return () => { alive = false; level.stop(); explode.stop(); };
  }, [inView, mode, n, level, explode]);

  const hover = mode === 'hover' ? {
    onPointerEnter: () => animate(explode, 0.8, { type: 'spring', stiffness: 70, damping: 13 }),
    onPointerLeave: () => animate(explode, 0, { type: 'spring', stiffness: 80, damping: 16 }),
  } : {};

  return (
    <div ref={ref} className={`live-tub ${className}`} {...hover}>
      <Tub steps={steps} level={level} explode={explode} showLabels={showLabels} />
    </div>
  );
}

export function shadeHex(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt)),
  );
  return `#${ch.map((c) => Math.min(255, Math.max(0, c)).toString(16).padStart(2, '0')).join('')}`;
}
