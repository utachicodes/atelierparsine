import { rng } from '../../lib/random.js';

// ---------------------------------------------------------------------------
// Croûte de craquelin : en cuisant, la pâte gonfle et fend la couche sucrée en
// plaques irrégulières séparées par des fissures sombres. On reproduit ça avec
// un diagramme de Voronoï : chaque cellule = une plaque, l'espace entre deux
// cellules rétrécies = une fissure.
// ---------------------------------------------------------------------------

// Garde la partie du polygone où a·x + b·y <= c (découpe de Sutherland-Hodgman).
function clip(poly, a, b, c) {
  const out = [];
  for (let i = 0; i < poly.length; i += 1) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dp = a * p[0] + b * p[1] - c;
    const dq = a * q[0] + b * q[1] - c;
    if (dp <= 0) out.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

// Points répartis sans se toucher (échantillonnage de Poisson simplifié).
function scatter(r, inside, box, count, minDist) {
  const pts = [];
  let tries = 0;
  while (pts.length < count && tries < count * 60) {
    tries += 1;
    const p = [box[0] + r() * (box[2] - box[0]), box[1] + r() * (box[3] - box[1])];
    if (!inside(p)) continue;
    if (pts.some((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < minDist * minDist)) continue;
    pts.push(p);
  }
  return pts;
}

// Coins arrondis : on passe par le milieu de chaque arête, le sommet sert de point de contrôle.
export function roundedPath(poly) {
  const n = poly.length;
  if (n < 3) return '';
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const f = (v) => v.toFixed(2);
  let m = mid(poly[n - 1], poly[0]);
  let d = `M${f(m[0])} ${f(m[1])}`;
  for (let i = 0; i < n; i += 1) {
    const v = poly[i];
    m = mid(v, poly[(i + 1) % n]);
    d += `Q${f(v[0])} ${f(v[1])} ${f(m[0])} ${f(m[1])}`;
  }
  return `${d}Z`;
}

// Contour fermé et lisse (Catmull-Rom) à travers des points.
export function closedSmooth(pts) {
  const n = pts.length;
  const f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

/**
 * Plaques de craquelin dans une boîte, gardées si leur centre est dans la forme.
 * @param {object} o
 * @param {number} o.seed
 * @param {[number,number,number,number]} o.box  xmin, ymin, xmax, ymax
 * @param {(p:[number,number]) => boolean} o.inside
 * @param {number} o.count    nombre de plaques
 * @param {number} o.gap      largeur des fissures
 * @param {(p:[number,number]) => [number,number]} [o.warp]  déformation (perspective)
 */
export function crackle({ seed, box, inside, count, gap, warp }) {
  const r = rng(seed);
  const area = (box[2] - box[0]) * (box[3] - box[1]);
  // Distance minimale basse : des plaques de tailles inégales, comme au four.
  const minDist = Math.sqrt(area / count) * 0.5;
  const seeds = scatter(r, inside, box, count, minDist);
  const pad = 20;
  const frame = [[box[0] - pad, box[1] - pad], [box[2] + pad, box[1] - pad], [box[2] + pad, box[3] + pad], [box[0] - pad, box[3] + pad]];

  return seeds.map((s, i) => {
    let cell = frame;
    for (let j = 0; j < seeds.length && cell.length; j += 1) {
      if (j === i) continue;
      const t = seeds[j];
      cell = clip(cell, t[0] - s[0], t[1] - s[1], (t[0] ** 2 + t[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2);
    }
    // Rétrécir vers le centre : l'écart devient la fissure (un peu irrégulière).
    const g = gap * (0.55 + r() * 0.9);
    let plate = cell.map((p) => {
      const dx = p[0] - s[0];
      const dy = p[1] - s[1];
      const dist = Math.hypot(dx, dy) || 1;
      const k = Math.max(0.35, 1 - g / dist);
      return [s[0] + dx * k, s[1] + dy * k];
    });
    if (warp) plate = plate.map(warp);
    const c = warp ? warp(s) : s;
    return { d: roundedPath(plate), c, v: r(), tilt: r() };
  });
}
