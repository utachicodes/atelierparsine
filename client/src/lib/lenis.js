// Référence unique vers l'instance Lenis (défilement fluide), accessible partout.
let instance = null;
export const setLenis = (lenis) => { instance = lenis; };
export const getLenis = () => instance;

export function lockScroll(locked) {
  if (locked) instance?.stop(); else instance?.start();
  document.documentElement.classList.toggle('is-locked', locked);
}

export function scrollToTop() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}
