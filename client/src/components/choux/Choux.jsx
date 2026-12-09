import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { rng } from '../../lib/random.js';
import { spring, prefersReducedMotion } from '../../lib/motion.js';
import { crackle, closedSmooth } from './crackle.js';

// 2 choux par parfum = 6 choux. On garde l'indice de parfum pour la coupe.
export function expandChoux(fillings = []) {
  return fillings.flatMap((filling, fillingIndex) =>
    Array.from({ length: filling.count || 0 }, () => ({ ...filling, fillingIndex })),
  ).map((chou, index) => ({ ...chou, index }));
}

export const hasHeart = (filling) => /caramel/i.test(filling?.label || '');

// Couleurs de croûte : plaques de craquelin caramélisées, fissures plus claires
// (la pâte à choux qui a poussé dessous apparaît entre les plaques).
const CRUST = { light: [228, 170, 98], mid: [199, 134, 66], dark: [150, 88, 38] };
const CRACK = '#DDAA68';
const EDGE = '#8A4F22';

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Couleur d'une plaque selon la lumière (venue du haut à gauche) et un peu de hasard.
function plateColor(light, v) {
  const l = clamp01(light + (v - 0.5) * 0.16);
  return l > 0.5 ? rgb(mix(CRUST.mid, CRUST.light, (l - 0.5) * 2)) : rgb(mix(CRUST.dark, CRUST.mid, l * 2));
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Grain de sucre : bruit fin, uniquement dans l'alpha, posé sur la croûte.
function Grain({ id, seed = 3, opacity = 0.5 }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed={seed} result="n" />
      <feColorMatrix in="n" type="matrix" values={`0 0 0 0 .34  0 0 0 0 .17  0 0 0 0 .05  ${4 * opacity} 0 0 0 ${-2.1 * opacity}`} />
    </filter>
  );
}

// Plaques de craquelin : bord sombre en bas à droite (épaisseur), arête claire en haut à gauche.
function Plates({ plates, scale = 1 }) {
  return plates.map((p, k) => (
    <g key={k}>
      <path d={p.d} fill={EDGE} opacity=".42" transform={`translate(${0.45 * scale} ${0.6 * scale})`} />
      <path d={p.d} fill={p.fill} />
      <path d={p.d} fill="none" stroke="#FFE3B5" strokeOpacity={clamp01(p.light) * 0.45} strokeWidth={0.4 * scale} transform={`translate(${-0.2 * scale} ${-0.28 * scale})`} />
    </g>
  ));
}

// ---------------------------------------------------------------------------
// Vue de dessus d'un chou : dôme bosselé, plaques de craquelin, sucre glace.
// ---------------------------------------------------------------------------
export function ChouTop({ seed = 1, size = 100 }) {
  const uid = useId().replace(/:/g, '');
  const shape = useMemo(() => {
    const r = rng(seed * 7919);
    const cx = 50;
    const cy = 48;
    const R = 36;
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    // Contour légèrement bosselé : aucun chou n'est un cercle parfait.
    const radius = (t) => R * (1 + 0.035 * Math.sin(3 * t + ph[0]) + 0.025 * Math.sin(5 * t + ph[1]) + 0.015 * Math.sin(8 * t + ph[2]));
    const outline = Array.from({ length: 28 }, (_, k) => {
      const t = (k / 28) * Math.PI * 2;
      return [cx + Math.cos(t) * radius(t), cy + Math.sin(t) * radius(t) * 0.97];
    });
    const inside = ([x, y]) => Math.hypot(x - cx, y - cy) < radius(Math.atan2(y - cy, x - cx)) + 2;
    // Sphère vue de dessus : les plaques s'écrasent vers le bord.
    const warp = ([x, y]) => {
      const dx = (x - cx) / R;
      const dy = (y - cy) / R;
      const d = Math.min(1, Math.hypot(dx, dy));
      const k = d ? Math.sin((d * Math.PI) / 2) / d : 1;
      return [cx + dx * k * R * 0.99, cy + dy * k * R * 0.99];
    };
    const plates = crackle({ seed: seed * 131 + 7, box: [cx - R - 4, cy - R - 4, cx + R + 4, cy + R + 4], inside, count: 52, gap: 0.62, warp })
      .map((p) => {
        // Lumière : forte en haut à gauche, sombre vers le bas à droite et sur les bords.
        const dx = (p.c[0] - cx) / R;
        const dy = (p.c[1] - cy) / R;
        const light = 0.72 - 0.4 * (dx * 0.55 + dy * 0.8) - 0.3 * Math.hypot(dx, dy) ** 2;
        return { ...p, fill: plateColor(light, p.v), light };
      });
    // Sucre glace : très fin, surtout sur le sommet.
    const sugar = Array.from({ length: 60 }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * R * 0.65;
      return { x: cx - 4 + Math.cos(a) * d, y: cy - 5 + Math.sin(a) * d * 0.9, s: 0.2 + r() * 0.45, o: 0.45 + r() * 0.5 };
    });
    return { d: closedSmooth(outline), plates, sugar, cx, cy, R };
  }, [seed]);

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`base-${uid}`} cx=".42" cy=".38" r=".7">
          <stop offset="0" stopColor="#EDC88C" />
          <stop offset="1" stopColor="#B57C42" />
        </radialGradient>
        <radialGradient id={`shade-${uid}`} cx=".36" cy=".3" r=".78">
          <stop offset="0" stopColor="#FFF3DC" stopOpacity=".22" />
          <stop offset=".45" stopColor="#FFF3DC" stopOpacity="0" />
          <stop offset=".78" stopColor="#3A1808" stopOpacity=".1" />
          <stop offset="1" stopColor="#3A1808" stopOpacity=".42" />
        </radialGradient>
        <radialGradient id={`sugar-${uid}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFFDF8" stopOpacity=".42" />
          <stop offset="1" stopColor="#FFFDF8" stopOpacity="0" />
        </radialGradient>
        <Grain id={`grain-${uid}`} seed={seed} opacity={0.55} />
        <clipPath id={`clip-${uid}`}><path d={shape.d} /></clipPath>
      </defs>

      {/* Fond = fissures : la pâte claire qui a poussé entre les plaques */}
      <path d={shape.d} fill={`url(#base-${uid})`} />
      <g clipPath={`url(#clip-${uid})`}>
        <Plates plates={shape.plates} scale={0.7} />
        <rect x="0" y="0" width="100" height="100" filter={`url(#grain-${uid})`} opacity=".55" />
        <path d={shape.d} fill={`url(#shade-${uid})`} />
        <ellipse cx={shape.cx - 5} cy={shape.cy - 6} rx={shape.R * 0.6} ry={shape.R * 0.52} fill={`url(#sugar-${uid})`} />
        {shape.sugar.map((s, k) => <circle key={k} cx={s.x} cy={s.y} r={s.s} fill="#FFFDF8" opacity={s.o} />)}
      </g>
      <path d={shape.d} fill="none" stroke="#5A2C10" strokeOpacity=".28" strokeWidth=".5" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// La boîte de 6, vue de dessus. Le chou choisi se soulève (ressort).
// ---------------------------------------------------------------------------
export function ChouxBox({ fillings = [], selected = -1, onSelect, interactive = true }) {
  const choux = expandChoux(fillings);
  const display = choux.length ? choux : Array.from({ length: 6 }, (_, index) => ({ index }));

  return (
    <div className="choux-box">
      <div className="choux-box-inner">
        {display.map((chou) => {
          const isActive = selected === chou.index;
          return (
            <motion.button
              type="button"
              key={chou.index}
              className={`chou-cell ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelect?.(chou.index)}
              disabled={!interactive}
              aria-label={`Chou ${chou.index + 1}${chou.label ? ` · ${chou.label}` : ''}`}
              aria-pressed={isActive}
              whileHover={interactive ? { y: -4, scale: 1.03 } : undefined}
              whileTap={interactive ? { scale: 0.96 } : undefined}
              animate={isActive ? { y: -10, scale: 1.08 } : { y: 0, scale: 1 }}
              transition={spring.ui}
            >
              <span className="chou-cell-shadow" />
              <ChouTop seed={chou.index + 3} />
            </motion.button>
          );
        })}
      </div>
      <div className="choux-box-label">
        <span className="mono-mark" aria-hidden="true" />
        Atelier Parsine · 6 choux
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Coupe d'un chou, vue de trois quarts. Le chapeau se soulève, une douille
// cannelée poche la crème en spirale, puis le cœur caramel coule du sommet.
// ---------------------------------------------------------------------------
const CX = 150;
const CUT_Y = 142;     // hauteur de la coupe
const CUT_RX = 104;
const CUT_RY = 19;     // ouverture vue légèrement de dessus
const BOTTOM = 214;
const CROWN = 74;
const TILT = CUT_RY / CUT_RX;

// Demi-largeur du chou selon la hauteur : ventre juste sous la coupe, fond arrondi.
function halfWidth(y) {
  if (y >= CUT_Y) {
    const t = (y - CUT_Y) / (BOTTOM - CUT_Y);
    return CUT_RX * (1 + 0.05 * Math.sin(Math.min(1, t / 0.45) * Math.PI * 0.5)) * Math.sqrt(1 - 0.5 * t ** 2.4);
  }
  const t = (CUT_Y - y) / (CUT_Y - CROWN);
  return CUT_RX * Math.sqrt(Math.max(0, 1 - t ** 2.2));
}

// Profil bosselé (chaque chou gonfle un peu différemment au four).
function profile(from, to, steps, seed, side) {
  const r = rng(seed);
  const ph = r() * 6.28;
  return Array.from({ length: steps + 1 }, (_, k) => {
    const y = from + ((to - from) * k) / steps;
    const bump = 1.8 * Math.sin(y * 0.09 + ph) + 1 * Math.sin(y * 0.23 + ph * 2);
    return [CX + side * (halfWidth(y) + bump), y];
  });
}

const toD = (pts) => pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L');
const f1 = (v) => v.toFixed(1);

// Spirale pochée : la douille part du bord, tourne en montant et en resserrant.
// On dessine dans l'ordre du pochage : chaque tour se pose sur le précédent,
// donc l'ordre de dessin suffit à gérer ce qui passe devant.
const PIPE = { turns: 2.35, r0: 78, r1: 12, h: 60, w0: 36, w1: 17, n: 240, start: Math.PI * 1.5 };

function shadeRgb(hex, amt) {
  return hexRgb(hex).map((v) => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)));
}

function pipeGeometry(color) {
  const base = hexRgb(color);
  const dark = shadeRgb(color, -0.28);
  // Reflets crème chaude plutôt que blanc pur : le chocolat ne vire pas au gris.
  const light = mix(base, [255, 241, 222], 0.5);
  const at = (s) => {
    const th = PIPE.start + s * PIPE.turns * Math.PI * 2;
    // Le rayon diminue vite au début puis plus lentement : la rosace reste large en bas.
    const rad = PIPE.r1 + (PIPE.r0 - PIPE.r1) * (1 - s) ** 1.2;
    const hgt = PIPE.h * (1 - (1 - s) ** 1.3);
    // Début plus fin (la crème commence à sortir), puis le boudin s'affine en montant.
    const w = (PIPE.w1 + (PIPE.w0 - PIPE.w1) * (1 - s)) * Math.min(1, 0.5 + (s / 0.07) * 0.5);
    return { s, th, rad, w, hgt, x: CX + Math.cos(th) * rad, y: CUT_Y - 2 - hgt + Math.sin(th) * rad * TILT };
  };
  const pts = Array.from({ length: PIPE.n + 1 }, (_, i) => at(i / PIPE.n));
  // Un trait continu par tour : le tour du dessus se pose sur celui du dessous.
  const nTurns = Math.ceil(PIPE.turns);
  const turns = Array.from({ length: nTurns }, (_, c) => {
    const i0 = Math.round((c / PIPE.turns) * PIPE.n);
    const i1 = Math.min(PIPE.n, Math.round(((c + 1) / PIPE.turns) * PIPE.n));
    const seg = pts.slice(Math.max(0, i0 - 1), i1 + 1);
    const w = seg.reduce((m, p) => m + p.w, 0) / seg.length;
    // Point de la surface du boudin : phi = 0 vers l'extérieur, 90° dessus, 180° vers le centre.
    // Projection identique au reste : x horizontal, hauteur vers le haut, profondeur aplatie par TILT.
    const surf = (p, phi) => {
      const rr = p.rad + Math.cos(phi) * p.w * 0.5;
      return [CX + Math.cos(p.th) * rr, CUT_Y - 2 - p.hgt - Math.sin(phi) * p.w * 0.42 + Math.sin(p.th) * rr * TILT];
    };
    // Une ligne le long du boudin, coupée là où la surface tourne le dos au regard.
    const ridge = (phi) => {
      let d = '';
      let pen = false;
      seg.forEach((p) => {
        const facing = Math.sin(phi) * 0.25 + Math.cos(phi) * Math.sin(p.th) * 0.97;
        if (facing > 0.05) {
          const [x, y] = surf(p, phi);
          d += `${pen ? 'L' : 'M'}${f1(x)} ${f1(y)}`;
          pen = true;
        } else pen = false;
      });
      return d;
    };
    const offset = (dy = 0, skip = 0) => `M${seg.slice(skip).map((p) => `${f1(p.x)} ${f1(p.y + p.w * dy)}`).join(' L')}`;
    return { c, w, from: seg[0].s, to: seg[seg.length - 1].s, d: offset, ridge };
  });
  return {
    pts,
    turns,
    base: rgb(base),
    dark: rgb(dark),
    light: rgb(light),
    deep: rgb(shadeRgb(color, -0.45)),
    box: { x0: CX - PIPE.r0 - PIPE.w0, x1: CX + PIPE.r0 + PIPE.w0, y0: CUT_Y - PIPE.h - PIPE.w1 - 10, y1: CUT_Y + PIPE.r0 * TILT + PIPE.w0 / 2 },
  };
}

// Douille cannelée en métal, au bout d'une poche transparente remplie de crème.
function Nozzle({ cream, shade }) {
  return (
    <g>
      <path d="M-30 -104 C-27 -76 -14 -50 -10 -31 L10 -31 C14 -50 27 -76 30 -104Z" fill={cream} />
      <path d="M-36 -108 C-32 -78 -15 -50 -11 -30 L11 -30 C15 -50 32 -78 36 -108Z" fill="#FFFFFF" fillOpacity=".28" stroke="#9A8E84" strokeOpacity=".55" strokeWidth="1" />
      <path d="M-24 -100 C-21 -78 -12 -56 -8 -38" stroke="#FFFFFF" strokeOpacity=".75" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M14 -60 C18 -72 22 -86 24 -100" stroke={shade} strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M-11 -33 L11 -33 L7 -4 L-7 -4Z" fill="#AEB4BA" />
      <path d="M-11 -33 L-6.5 -4 L-2.5 -4 L-5 -33Z" fill="#EEF1F4" opacity=".85" />
      <path d="M6 -33 L11 -33 L7 -4 L4.5 -4Z" fill="#7F868D" opacity=".6" />
      <path d="M-7 -4 L-5.2 0.5 L-2.6 -2.6 L0 0.5 L2.6 -2.6 L5.2 0.5 L7 -4Z" fill="#848B92" />
    </g>
  );
}

export function ChouCut({ filling, open = true }) {
  const uid = useId().replace(/:/g, '');
  const color = filling?.color || '#F3E2B3';
  const heart = hasHeart(filling);
  const reduce = prefersReducedMotion();
  const creamRef = useRef(null);
  const nozzleRef = useRef(null);
  const [piped, setPiped] = useState(reduce);

  const g = useMemo(() => {
    // Base : de la coupe jusqu'au fond arrondi, fermée par le bord avant de l'ouverture.
    const left = profile(CUT_Y, BOTTOM - 10, 14, 11, -1);
    const right = profile(CUT_Y, BOTTOM - 10, 14, 23, 1);
    const lb = left[left.length - 1];
    const rb = right[right.length - 1];
    const baseD = `M${toD(right)} C${f1(rb[0] - 6)} ${BOTTOM + 6} ${f1(CX + 40)} ${BOTTOM + 9} ${CX} ${BOTTOM + 9} C${f1(CX - 40)} ${BOTTOM + 9} ${f1(lb[0] + 6)} ${BOTTOM + 6} ${f1(lb[0])} ${f1(lb[1])} L${toD([...left].reverse())}`
      + ` A${CUT_RX} ${CUT_RY} 0 0 0 ${f1(right[0][0])} ${CUT_Y}Z`;

    // Chapeau : dôme de la coupe jusqu'au sommet.
    const lidL = profile(CUT_Y, CROWN, 16, 37, -1);
    const lidR = profile(CUT_Y, CROWN, 16, 41, 1);
    const lidD = `M${toD(lidL)} L${toD([...lidR].reverse())} A${CUT_RX} ${CUT_RY * 0.5} 0 0 1 ${f1(lidL[0][0])} ${f1(lidL[0][1])}Z`;

    // Craquelin sur la face visible : plaques compressées vers les côtés (courbure).
    const warpSide = ([x, y]) => {
      const u = Math.max(-1, Math.min(1, (x - CX) / (CUT_RX + 8)));
      return [CX + Math.sin((u * Math.PI) / 2) * (CUT_RX + 8), y];
    };
    const insideLid = ([x, y]) => y < CUT_Y + 2 && Math.abs(x - CX) < halfWidth(y) + 4;
    const insideBase = ([x, y]) => y > CUT_Y && y < BOTTOM + 8 && Math.abs(x - CX) < halfWidth(Math.min(y, BOTTOM)) + 4;
    const light = (p) => {
      const dx = (p.c[0] - CX) / CUT_RX;
      const dy = (p.c[1] - (CROWN + 30)) / 130;
      return 0.78 - 0.3 * dx - 0.75 * dy - 0.45 * dx * dx;
    };
    const paint = (plates) => plates.map((p) => ({ ...p, fill: plateColor(light(p), p.v), light: light(p) }));
    const lidPlates = paint(crackle({ seed: 909, box: [CX - 116, CROWN - 6, CX + 116, CUT_Y + 4], inside: insideLid, count: 120, gap: 0.85, warp: warpSide }));
    const basePlates = paint(crackle({ seed: 313, box: [CX - 116, CUT_Y - 2, CX + 116, BOTTOM + 10], inside: insideBase, count: 100, gap: 0.85, warp: warpSide }));

    // Mie de la tranche : alvéoles irrégulières de la pâte à choux.
    const r = rng(77);
    const pores = Array.from({ length: 60 }, () => {
      const a = r() * Math.PI * 2;
      const rad = 0.86 + r() * 0.1;
      return { x: CX + Math.cos(a) * CUT_RX * rad, y: CUT_Y + Math.sin(a) * CUT_RY * rad, rx: 0.8 + r() * 2.2, ry: 0.5 + r() * 1.1, o: 0.3 + r() * 0.4 };
    });
    const sugar = Array.from({ length: 80 }, () => ({ x: CX - 72 + r() * 120, y: CROWN + 4 + r() * 34, s: 0.3 + r() * 0.7, o: 0.35 + r() * 0.5 }));
    return { baseD, lidD, lidPlates, basePlates, pores, sugar };
  }, []);

  const pipe = useMemo(() => pipeGeometry(color), [color]);
  const tip = pipe.pts[pipe.pts.length - 1];

  // Pochage : chaque tronçon se dessine (trait en pointillé qui avance) au rythme
  // de la douille, directement dans le DOM pour ne pas re-rendre à chaque image.
  useEffect(() => {
    const root = creamRef.current;
    const nozzle = nozzleRef.current;
    if (!root) return undefined;
    const groups = Array.from(root.querySelectorAll('[data-turn]')).map((el) => ({
      el,
      from: Number(el.dataset.from),
      to: Number(el.dataset.to),
      paths: Array.from(el.querySelectorAll('path:not([data-free])')),
    }));
    const show = (s) => groups.forEach((gp) => {
      const k = clamp01((s - gp.from) / (gp.to - gp.from));
      gp.el.style.display = k > 0 ? '' : 'none';
      gp.paths.forEach((pth) => { pth.style.strokeDashoffset = String(1 - k); });
    });
    if (!open || reduce) {
      show(open ? 1 : 0);
      if (nozzle) nozzle.style.opacity = '0';
      setPiped(open);
      return undefined;
    }
    show(0);
    setPiped(false);
    const delay = 650;
    const dur = 1800;
    const lift = 420;
    let raf;
    const t0 = performance.now();
    const frame = (now) => {
      const t = now - t0 - delay;
      if (t < 0) {
        raf = requestAnimationFrame(frame);
        return;
      }
      // Presque régulier, avec une main qui ralentit pour finir la pointe.
      const k = Math.min(1, t / dur);
      const s = k < 0.85 ? k * 1.04 : 0.884 + (1 - (1 - (k - 0.85) / 0.15) ** 2) * 0.116;
      show(s);
      const p = pipe.pts[Math.min(PIPE.n, Math.round(s * PIPE.n))];
      if (nozzle) {
        const up = t > dur ? Math.min(1, (t - dur) / lift) : 0;
        nozzle.style.opacity = String(Math.min(1, t / 140) * (1 - up));
        nozzle.setAttribute('transform', `translate(${f1(p.x)} ${f1(p.y - p.w * 0.42 - up * up * 46)}) rotate(${f1(Math.cos(p.th) * 5)})`);
      }
      if (t < dur + lift) raf = requestAnimationFrame(frame);
      else setPiped(true);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [open, reduce, pipe]);

  // Caramel : une flaque posée sur la pointe, trois coulures qui s'affinent et finissent en goutte.
  const cx0 = tip.x;
  const cy0 = tip.y - tip.w * 0.25;
  const pool = closedSmooth(Array.from({ length: 12 }, (_, k) => {
    const t = (k / 12) * Math.PI * 2;
    const r = 1 + 0.08 * Math.sin(3 * t + 1) + 0.05 * Math.sin(5 * t);
    return [cx0 + Math.cos(t) * 21 * r, cy0 + Math.sin(t) * 8.5 * r];
  }));
  const drips = [
    { at: -0.82, len: 15, w: 9, bend: -3 },
    { at: -0.3, len: 27, w: 10, bend: -1 },
    { at: 0.28, len: 11, w: 8, bend: 1 },
    { at: 0.74, len: 21, w: 9, bend: 3 },
  ].map((d) => {
    const x = cx0 + d.at * 19;
    const y = cy0 + Math.sqrt(1 - d.at * d.at) * 6.5;
    const ex = x + d.bend;
    const ey = y + d.len;
    const hw = d.w / 2;
    const bw = hw * 0.62;
    // Large à la sortie de la flaque, s'amincit, puis goutte ronde au bout.
    return `M${f1(x - hw * 1.5)} ${f1(y - 4)} C${f1(x - hw * 0.9)} ${f1(y + d.len * 0.15)} ${f1(ex - bw * 0.6)} ${f1(ey - bw * 3)} ${f1(ex - bw)} ${f1(ey - bw * 0.4)}`
      + ` A${f1(bw * 1.05)} ${f1(bw * 1.05)} 0 1 0 ${f1(ex + bw)} ${f1(ey - bw * 0.4)}`
      + ` C${f1(ex + bw * 0.6)} ${f1(ey - bw * 3)} ${f1(x + hw * 0.9)} ${f1(y + d.len * 0.15)} ${f1(x + hw * 1.5)} ${f1(y - 4)}Z`;
  });

  return (
    <svg viewBox="0 -66 300 326" className="chou-cut" role="img" aria-label={filling?.label || 'Chou'}>
      <defs>
        <clipPath id={`base-${uid}`}><path d={g.baseD} /></clipPath>
        <clipPath id={`lid-${uid}`}><path d={g.lidD} /></clipPath>
        <linearGradient id={`vol-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#2A1206" stopOpacity=".42" />
          <stop offset=".24" stopColor="#FFF1D6" stopOpacity=".16" />
          <stop offset=".55" stopColor="#FFF1D6" stopOpacity="0" />
          <stop offset="1" stopColor="#2A1206" stopOpacity=".46" />
        </linearGradient>
        <linearGradient id={`under-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2A1206" stopOpacity="0" />
          <stop offset=".55" stopColor="#2A1206" stopOpacity=".08" />
          <stop offset="1" stopColor="#2A1206" stopOpacity=".5" />
        </linearGradient>
        <linearGradient id={`lidUnder-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2A1206" stopOpacity=".05" />
          <stop offset="1" stopColor="#2A1206" stopOpacity=".3" />
        </linearGradient>
        <radialGradient id={`hollow-${uid}`} cx=".5" cy=".35" r=".6">
          <stop offset="0" stopColor="#B08048" />
          <stop offset=".7" stopColor="#CFA266" />
          <stop offset="1" stopColor="#E2BF86" />
        </radialGradient>
        <radialGradient id={`floor-${uid}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#2a1215" stopOpacity=".36" />
          <stop offset=".6" stopColor="#2a1215" stopOpacity=".1" />
          <stop offset="1" stopColor="#2a1215" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`caramel-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#7E3A0E" />
          <stop offset=".35" stopColor="#B4621E" />
          <stop offset=".7" stopColor="#C77A2D" />
          <stop offset="1" stopColor="#8A4312" />
        </linearGradient>
        <Grain id={`grain-${uid}`} seed={5} opacity={0.6} />
        {/* Crème : lumière en haut à gauche, ombre à droite et vers la base */}
        <radialGradient id={`cream-${uid}`} gradientUnits="userSpaceOnUse" cx={CX - 40} cy={CUT_Y - 70} r="150">
          <stop offset="0" stopColor={pipe.light} />
          <stop offset=".45" stopColor={pipe.base} />
          <stop offset="1" stopColor={pipe.dark} />
        </radialGradient>
      </defs>

      {/* Ombre au sol : douce et large, plus dense sous le chou */}
      <ellipse cx={CX} cy={BOTTOM + 8} rx="124" ry="15" fill={`url(#floor-${uid})`} />
      <ellipse cx={CX} cy={BOTTOM + 7} rx="62" ry="4" fill="#2a1215" opacity=".14" />

      {/* ------------------------------------------------------ Base */}
      <path d={g.baseD} fill={CRACK} />
      <g clipPath={`url(#base-${uid})`}>
        <Plates plates={g.basePlates} scale={1.4} />
        <rect x="0" y={CUT_Y - 4} width="300" height="90" filter={`url(#grain-${uid})`} opacity=".5" />
        <path d={g.baseD} fill={`url(#vol-${uid})`} />
        <path d={g.baseD} fill={`url(#under-${uid})`} />
      </g>
      {/* Tranche : croûte fine, mie claire alvéolée, cavité creuse au centre */}
      <ellipse cx={CX} cy={CUT_Y} rx={CUT_RX + 1} ry={CUT_RY + 0.5} fill="#B4763A" />
      <ellipse cx={CX} cy={CUT_Y + 0.6} rx={CUT_RX - 3} ry={CUT_RY - 0.8} fill="#EFD5A2" />
      <ellipse cx={CX} cy={CUT_Y + 0.8} rx={CUT_RX - 15} ry={CUT_RY - 4} fill={`url(#hollow-${uid})`} />
      {g.pores.map((p, k) => <ellipse key={k} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill="#B98447" opacity={p.o} />)}

      {/* ----------------------------------------------------- Crème */}
      <g ref={creamRef}>
        {/* Ombre de la crème sur la mie */}
        <ellipse cx={CX} cy={CUT_Y + 3} rx={PIPE.r0 + 10} ry={(PIPE.r0 + 10) * TILT} fill="#5A3414" opacity={piped ? 0.16 : 0} style={{ transition: 'opacity .6s' }} />
        {pipe.turns.map((tn) => {
          const dash = { pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 };
          const w = tn.w;
          return (
            <g key={tn.c} data-turn={tn.c} data-from={tn.from} data-to={tn.to} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Ombre portée sous le boudin, sur le tour du dessous */}
              <path d={tn.d(0.2, tn.c ? 4 : 0)} stroke="#5B2E12" strokeOpacity=".22" strokeWidth={w * 0.9} {...dash} />
              <path d={tn.d(0)} stroke={`url(#cream-${uid})`} strokeWidth={w} {...dash} />
              {/* Le masque suit le boudin déjà poché : les cannelures n'avancent jamais avant la crème */}
              <mask id={`turn-${uid}-${tn.c}`} maskUnits="userSpaceOnUse" x="0" y="-66" width="300" height="326">
                <path d={tn.d(0)} stroke="#fff" strokeWidth={w + 2} {...dash} />
              </mask>
              <g mask={`url(#turn-${uid}-${tn.c})`}>
                {/* Cannelures de la douille étoilée, posées sur la surface du boudin */}
                {[-0.5, -0.05, 0.4, 0.85, 1.3, 1.75, 2.2, 2.65].map((phi, k) => (
                  <path key={k} data-free="" d={tn.ridge(phi)} stroke={pipe.dark} strokeOpacity=".26" strokeWidth={w * 0.065} />
                ))}
                {[-0.28, 0.18, 0.62, 1.07, 1.52, 1.97, 2.42].map((phi, k) => (
                  <path key={`l${k}`} data-free="" d={tn.ridge(phi)} stroke={pipe.light} strokeOpacity=".5" strokeWidth={w * 0.06} />
                ))}
                {/* Reflet mat sur le dessus, côté lumière */}
                <path data-free="" d={tn.ridge(1.2)} stroke="#FFFDF7" strokeOpacity=".3" strokeWidth={w * 0.14} />
              </g>
            </g>
          );
        })}
        {/* Pointe : la douille se relève et laisse un petit pic */}
        <path
          d={`M${f1(tip.x - 9)} ${f1(tip.y - 4)} C${f1(tip.x - 7)} ${f1(tip.y - 14)} ${f1(tip.x - 2)} ${f1(tip.y - 20)} ${f1(tip.x + 3)} ${f1(tip.y - 27)} C${f1(tip.x + 4)} ${f1(tip.y - 18)} ${f1(tip.x + 9)} ${f1(tip.y - 12)} ${f1(tip.x + 9)} ${f1(tip.y - 4)}Z`}
          fill={`url(#cream-${uid})`}
          opacity={piped ? 1 : 0}
          style={{ transition: 'opacity .2s' }}
        />
        <path d={`M${f1(tip.x - 3)} ${f1(tip.y - 8)} C${f1(tip.x - 1)} ${f1(tip.y - 15)} ${f1(tip.x + 1)} ${f1(tip.y - 19)} ${f1(tip.x + 3)} ${f1(tip.y - 24)}`} stroke={pipe.light} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity={piped ? 0.8 : 0} />
      </g>

      {/* Cœur caramel : déborde du sommet et coule le long de la crème */}
      {heart && (
        <g opacity={piped ? 1 : 0} style={{ transition: 'opacity .25s' }}>
          {drips.map((d, k) => (
            <motion.path
              key={k}
              d={d}
              fill={`url(#caramel-${uid})`}
              initial={false}
              animate={{ scaleY: piped ? 1 : 0.1 }}
              transition={{ duration: 1.3 + k * 0.5, ease: [0.25, 0.7, 0.3, 1], delay: piped ? 0.1 + k * 0.15 : 0 }}
              style={{ originY: 0, transformBox: 'fill-box' }}
            />
          ))}
          <path d={pool} fill={`url(#caramel-${uid})`} />
          <ellipse cx={cx0 - 2} cy={cy0 - 1.5} rx="9" ry="3.4" fill="#E2984C" opacity=".55" />
          <path d={`M${f1(cx0 - 9)} ${f1(cy0 - 2)} Q${f1(cx0 - 3)} ${f1(cy0 - 5.5)} ${f1(cx0 + 5)} ${f1(cy0 - 4)}`} stroke="#FFF1D8" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".85" />
          <circle cx={cx0 + 9} cy={cy0 + 1} r="1.1" fill="#FFF1D8" opacity=".6" />
        </g>
      )}

      {/* --------------------------------------------------- Chapeau */}
      <motion.g
        initial={{ y: 0, x: 0, rotate: 0 }}
        animate={open
          ? { y: [0, -58, -96], x: [0, 4, 30], rotate: [0, -3, 15] }
          : { y: 0, x: 0, rotate: 0 }}
        transition={open && !reduce
          ? { duration: 0.95, times: [0, 0.45, 1], ease: [[0.3, 0, 0.2, 1], [0.25, 0.9, 0.3, 1.05]] }
          : { duration: reduce ? 0 : 0.5 }}
        style={{ originX: 1, originY: 1 }}
      >
        {/* Dessous du chapeau : la mie claire et creuse, visible quand il bascule */}
        <ellipse cx={CX} cy={CUT_Y} rx={CUT_RX - 1} ry={CUT_RY * 0.78} fill="#B4763A" />
        <ellipse cx={CX} cy={CUT_Y} rx={CUT_RX - 4} ry={CUT_RY * 0.68} fill="#EBCB92" />
        <ellipse cx={CX} cy={CUT_Y - 0.5} rx={CUT_RX - 16} ry={CUT_RY * 0.48} fill="#B98447" opacity=".7" />
        <path d={g.lidD} fill={CRACK} />
        <g clipPath={`url(#lid-${uid})`}>
          <Plates plates={g.lidPlates} scale={1.4} />
          <rect x="0" y={CROWN - 8} width="300" height="80" filter={`url(#grain-${uid})`} opacity=".5" />
          <path d={g.lidD} fill={`url(#vol-${uid})`} />
          <path d={g.lidD} fill={`url(#lidUnder-${uid})`} />
          {g.sugar.map((s, k) => <circle key={k} cx={s.x} cy={s.y} r={s.s} fill="#FFFDF8" opacity={s.o} />)}
        </g>
      </motion.g>

      {/* Douille, visible seulement pendant le pochage, devant le chapeau */}
      <g ref={nozzleRef} style={{ opacity: 0 }}><Nozzle cream={pipe.base} shade={pipe.dark} /></g>
    </svg>
  );
}
