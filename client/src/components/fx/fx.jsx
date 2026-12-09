import { Children, Fragment, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import {
  motion, useAnimationFrame, useMotionValue, useScroll, useSpring,
  useTransform, useVelocity,
} from 'motion/react';
import { ease, prefersReducedMotion, spring } from '../../lib/motion.js';
import { setLenis } from '../../lib/lenis.js';
import { useIntro } from './Preloader.jsx';

// ------------------------------------------------------------------ Lenis
// Défilement avec inertie : la page "glisse" au lieu de sauter par crans.
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    setLenis(lenis);
    let frame;
    const raf = (time) => { lenis.raf(time); frame = requestAnimationFrame(raf); };
    frame = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(frame); lenis.destroy(); setLenis(null); };
  }, []);
  return null;
}

// -------------------------------------------------------------- SplitText
// Chaque mot sort d'un masque, avec une légère rotation qui se redresse.
// Les mots entre *astérisques* sont en italique (accent typographique).
// Le déclencheur est sur le parent (jamais masqué) ; les mots suivent par variantes.
const wordVariants = {
  hidden: { y: '115%', rotate: 6 },
  shown: (i) => ({ y: '0%', rotate: 0, transition: { duration: 1.15, ease: ease.out, delay: i } }),
};

export function SplitText({
  text, as: Tag = 'span', className = '', delay = 0, stagger = 0.065, onView = false,
}) {
  const { ready } = useIntro();
  const Comp = motion[Tag];
  const words = [];
  let italic = false;
  text.split(' ').forEach((raw) => {
    let word = raw;
    if (word.startsWith('*')) { italic = true; word = word.slice(1); }
    const closes = word.endsWith('*');
    if (closes) word = word.slice(0, -1);
    words.push({ word, italic });
    if (closes) italic = false;
  });

  const trigger = onView
    ? { initial: 'hidden', whileInView: 'shown', viewport: { once: true, margin: '0px 0px -10% 0px' } }
    : { initial: 'hidden', animate: ready ? 'shown' : 'hidden' };

  return (
    <Comp className={`split ${className}`} aria-label={text.replace(/\*/g, '')} {...trigger}>
      {words.map(({ word, italic: it }, i) => (
        <Fragment key={i}>
          <span className="split-mask" aria-hidden="true">
            <motion.span
              className={`split-word ${it ? 'is-italic' : ''}`}
              variants={wordVariants}
              custom={delay + i * stagger}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </Comp>
  );
}

// ----------------------------------------------------------------- Reveal
export function Reveal({ children, delay = 0, y = 36, className = '', as = 'div' }) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 1, ease: ease.out, delay }}
    >
      {children}
    </Comp>
  );
}

// Enfants révélés l'un après l'autre.
export function Stagger({ children, className = '', gap = 0.08, y = 28 }) {
  return (
    <div className={className}>
      {Children.map(children, (child, i) => child && (
        <motion.div
          initial={{ opacity: 0, y }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-6% 0px' }}
          transition={{ duration: 0.9, ease: ease.out, delay: i * gap }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}

// --------------------------------------------------------------- Magnetic
// Le bouton est attiré par le pointeur, son contenu un peu plus (profondeur).
export function Magnetic({ children, strength = 0.35, className = '' }) {
  const ref = useRef(null);
  const x = useSpring(0, spring.magnetic);
  const y = useSpring(0, spring.magnetic);
  const ix = useTransform(x, (v) => v * 0.45);
  const iy = useTransform(y, (v) => v * 0.45);

  function move(e) {
    if (e.pointerType !== 'mouse') return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  }
  function leave() { x.set(0); y.set(0); }

  return (
    <motion.div
      ref={ref}
      className={`magnetic ${className}`}
      style={{ x, y }}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <motion.div className="magnetic-inner" style={{ x: ix, y: iy }}>{children}</motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------- Marquee
// Défile en continu ; la vitesse et le sens suivent la vitesse du scroll.
const wrap = (min, max, v) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

export function Marquee({ items, speed = 2.2, className = '' }) {
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const skew = useTransform(velocity, [-2000, 2000], [6, -6]);
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);
  const direction = useRef(-1);

  useAnimationFrame((_, delta) => {
    let move = direction.current * speed * (delta / 1000);
    if (factor.get() < 0) direction.current = 1;
    else if (factor.get() > 0) direction.current = -1;
    move += direction.current * Math.abs(move * factor.get());
    base.set(base.get() + move);
  });

  const row = (
    <span className="marquee-row">
      {items.map((item, i) => (
        <span key={i} className="marquee-item">
          {item}
          <span className="marquee-dot" aria-hidden="true" />
        </span>
      ))}
    </span>
  );

  return (
    <div className={`marquee ${className}`} aria-label={items.join(', ')}>
      <motion.div className="marquee-track" style={{ x, skewX: skew }} aria-hidden="true">
        {row}{row}
      </motion.div>
    </div>
  );
}

// ---------------------------------------------------------- ParallaxImage
// L'image se dévoile (rideau) puis glisse plus lentement que la page.
export function ParallaxImage({ src, alt, className = '', amount = 12, delay = 0, onMount = false }) {
  const ref = useRef(null);
  const { ready } = useIntro();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${amount}%`, `${amount}%`]);

  const hidden = { clipPath: 'inset(100% 0% 0% 0%)' };
  const shown = { clipPath: 'inset(0% 0% 0% 0%)' };
  const trigger = onMount
    ? { animate: ready ? shown : hidden }
    : { whileInView: shown, viewport: { once: true, margin: '-10% 0px' } };

  return (
    <motion.div
      ref={ref}
      className={`pimg ${className}`}
      initial={hidden}
      {...trigger}
      transition={{ duration: 1.5, ease: ease.inOut, delay }}
    >
      <motion.img
        src={src}
        alt={alt}
        style={{ y }}
        initial={{ scale: 1.45 }}
        {...(onMount ? { animate: ready ? { scale: 1.2 } : { scale: 1.45 } } : { whileInView: { scale: 1.2 }, viewport: { once: true } })}
        transition={{ duration: 2, ease: ease.out, delay }}
        draggable={false}
      />
    </motion.div>
  );
}

// ------------------------------------------------------------ RotatingSeal
export function RotatingSeal({ size = 150, className = '', text = 'ATELIER PARSINE · BAKERY · FAIT MAIN · ' }) {
  const { scrollY } = useScroll();
  const rotate = useTransform(scrollY, (v) => v * 0.12);
  return (
    <motion.div className={`seal ${className}`} style={{ width: size, height: size }}>
      <motion.svg viewBox="0 0 200 200" className="seal-ring" style={{ rotate }} aria-hidden="true">
        <defs>
          <path id="seal-circle" d="M 100,100 m -78,0 a 78,78 0 1,1 156,0 a 78,78 0 1,1 -156,0" />
        </defs>
        <text className="seal-text">
          <textPath href="#seal-circle" textLength="488">{text}</textPath>
        </text>
      </motion.svg>
      <span className="seal-mono mono-mark" aria-hidden="true" />
    </motion.div>
  );
}

// ---------------------------------------------------------------- PageShell
// Transition entre pages : un rideau bordeaux monte, puis se retire vers le haut.
export function PageShell({ children, className = '' }) {
  return (
    <>
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 1, ease: ease.out, delay: 0.42 } }}
        exit={{ opacity: 0, y: -16, transition: { duration: 0.4, ease: ease.inOut } }}
      >
        {children}
      </motion.div>
      <motion.div
        className="curtain"
        aria-hidden="true"
        initial={{ scaleY: 1, originY: 0 }}
        animate={{ scaleY: 0, originY: 0, transition: { scaleY: { duration: 0.8, ease: ease.inOut, delay: 0.05 }, originY: { duration: 0 } } }}
        exit={{ scaleY: 1, originY: 1, transition: { scaleY: { duration: 0.55, ease: ease.inOut }, originY: { duration: 0 } } }}
      >
        <motion.span
          className="curtain-mono mono-mark"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0, transition: { duration: 0.25 } }}
          exit={{ opacity: 1, transition: { duration: 0.3, delay: 0.25 } }}
        />
      </motion.div>
    </>
  );
}
