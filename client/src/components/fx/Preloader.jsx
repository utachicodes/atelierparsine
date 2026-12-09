import { createContext, useContext, useEffect, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { ease, prefersReducedMotion } from '../../lib/motion.js';
import { lockScroll } from '../../lib/lenis.js';

// `ready` passe à true quand le rideau d'ouverture se lève : les animations
// d'entrée de la page d'accueil attendent ce signal pour ne pas jouer "dessous".
const IntroContext = createContext({ ready: true });
export const useIntro = () => useContext(IntroContext);

const SEEN_KEY = 'ap_intro_seen';

export function IntroProvider({ children }) {
  // Seulement à l'arrivée sur l'accueil : un lien direct (carte, atelier…) s'ouvre tout de suite.
  const skip = typeof window !== 'undefined'
    && (window.location.pathname !== '/' || sessionStorage.getItem(SEEN_KEY) || prefersReducedMotion());
  const [ready, setReady] = useState(Boolean(skip));
  const [show, setShow] = useState(!skip);

  return (
    <IntroContext.Provider value={{ ready }}>
      {children}
      <AnimatePresence>
        {show && (
          <Preloader
            onDone={() => {
              sessionStorage.setItem(SEEN_KEY, '1');
              setReady(true);
              setShow(false);
            }}
          />
        )}
      </AnimatePresence>
    </IntroContext.Provider>
  );
}

function Preloader({ onDone }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => String(Math.round(v)).padStart(3, '0'));
  const bar = useTransform(count, [0, 100], [0, 1]);

  useEffect(() => {
    lockScroll(true);
    // Le compteur ralentit vers la fin, comme un vrai chargement.
    const controls = animate(count, 100, { duration: 1.2, ease: [0.65, 0, 0.35, 1] });
    controls.then(() => setTimeout(onDone, 150));
    // Un clic ou une touche passe l'écran d'ouverture.
    const skipNow = () => { controls.stop(); onDone(); };
    window.addEventListener('pointerdown', skipNow, { once: true });
    window.addEventListener('keydown', skipNow, { once: true });
    return () => {
      controls.stop(); lockScroll(false);
      window.removeEventListener('pointerdown', skipNow);
      window.removeEventListener('keydown', skipNow);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div
      className="preloader"
      initial={{ y: 0 }}
      exit={{ y: '-100%', transition: { duration: 0.8, ease: ease.inOut } }}
    >
      <motion.div
        className="preloader-seal"
        initial={{ clipPath: 'inset(100% 0 0 0)', scale: 0.92 }}
        animate={{ clipPath: 'inset(0% 0 0 0)', scale: 1 }}
        exit={{ y: -60, opacity: 0, transition: { duration: 0.6, ease: ease.inOut } }}
        transition={{ duration: 1.4, ease: ease.inOut, delay: 0.15 }}
      >
        <img src="/brand/seal.png" alt="" />
      </motion.div>

      <div className="preloader-foot">
        <span>Atelier Parsine · Bakery</span>
        <motion.span className="preloader-count">{rounded}</motion.span>
      </div>
      <motion.div className="preloader-bar" style={{ scaleX: bar }} />
    </motion.div>
  );
}
