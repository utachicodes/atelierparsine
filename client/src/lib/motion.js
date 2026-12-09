// Courbes et ressorts partagés : toute l'interface bouge avec la même "physique".
export const ease = {
  out: [0.22, 1, 0.36, 1],       // décélération longue, type "expo out"
  inOut: [0.76, 0, 0.24, 1],     // rideaux et transitions de page
  soft: [0.33, 1, 0.68, 1],
};

export const spring = {
  // Ressort souple avec un léger rebond : sensation de matière (couches, cartes).
  layer: { type: 'spring', stiffness: 70, damping: 14, mass: 1 },
  ui: { type: 'spring', stiffness: 380, damping: 32 },
  snappy: { type: 'spring', stiffness: 520, damping: 28 },
  magnetic: { stiffness: 220, damping: 18, mass: 0.4 },
};

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
