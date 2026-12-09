import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';

// Curseur personnalisé (souris uniquement) : un point précis + un anneau qui
// suit avec retard. Au survol d'un élément `data-cursor="Texte"`, l'anneau
// grossit et affiche le texte.
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [state, setState] = useState({ hover: false, label: '' });
  const [down, setDown] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 260, damping: 26, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 260, damping: 26, mass: 0.6 });

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return undefined;
    setEnabled(true);
    document.documentElement.classList.add('has-cursor');

    const move = (e) => { x.set(e.clientX); y.set(e.clientY); };
    const over = (e) => {
      const target = e.target.closest?.('[data-cursor], a, button, input, select, textarea, label');
      if (!target) return setState({ hover: false, label: '' });
      const label = target.getAttribute('data-cursor') || '';
      const isField = /INPUT|TEXTAREA|SELECT/.test(target.tagName);
      setState({ hover: !isField, label });
    };
    const press = () => setDown(true);
    const release = () => setDown(false);

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerover', over);
    window.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', release);
    return () => {
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
    };
  }, [x, y]);

  if (!enabled) return null;
  const size = state.label ? 92 : state.hover ? 54 : 34;

  return (
    <>
      <motion.div className="cursor-dot" style={{ x, y }} animate={{ scale: state.label ? 0 : down ? 0.6 : 1 }} />
      <motion.div
        className={`cursor-ring ${state.label ? 'has-label' : ''}`}
        style={{ x: rx, y: ry }}
        animate={{ width: size, height: size, scale: down ? 0.88 : 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      >
        <AnimatePresence>
          {state.label && (
            <motion.span
              key={state.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {state.label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
