// Déduit la nature d'une couche à partir de son libellé (données du seed),
const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function layerKind(label) {
  const t = norm(label);
  if (t.includes('bords') || t.includes('centre')) return 'topping';
  if (t.includes('boudoir')) return 'boudoir';
  if (t.includes('feuilletine') || t.includes('croustillant')) return 'crunch';
  if (t.includes('filet')) return 'drizzle';
  if (t.includes('brisures')) return 'crumbs';
  return 'cream';
}

// Biscuit posé au centre de la finition.
export function cookieOf(label = '') {
  const t = norm(label);
  if (!t.includes('centre')) return null;
  if (t.includes('oreo')) return 'oreo';
  if (t.includes('speculoos') || t.includes('biscoff')) return 'speculoos';
  return null;
}

// Couleur du filet versé sur la finition, s'il y en a un.
export function drizzleOf(label = '') {
  const t = norm(label);
  if (t.includes('biscoff')) return '#A8642A';
  if (t.includes('chocolat') && t.includes('filet')) return '#3B1E14';
  return null;
}
