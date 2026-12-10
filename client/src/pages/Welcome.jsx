import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Magnetic, Marquee, PageShell, ParallaxImage, Reveal, RotatingSeal, SplitText,
} from '../components/fx/fx.jsx';
import { useIntro } from '../components/fx/Preloader.jsx';
import Tub, { LiveTub } from '../components/tiramisu/Tub.jsx';
import { heroPhotos } from '../lib/media.js';
import { ease } from '../lib/motion.js';

// Recette exacte du Tiramisu Oreo 380 ml (identique au seed) pour la vitrine.
const OREO_380 = [
  { label: '3 boudoirs, 1re couche', detail: '3 Boudoir Biscuits (first layer)', color: '#C9A46A' },
  { label: 'Filet de chocolat', detail: 'Chocolate Drizzle', color: '#5D4037' },
  { label: 'Brisures d’Oreo', detail: 'Crushed Oreo', color: '#3B3B42' },
  { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
  { label: '3 boudoirs, 2e couche', detail: '3 Boudoir Biscuits (second layer)', color: '#C9A46A' },
  { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone (again)', color: '#FFF8E7' },
  { label: 'Brisures d’Oreo sur les bords & Oreo entier au centre', detail: 'Crushed Oreo on the edge & whole Oreo in the center', color: '#2E2E34' },
];

const CHOUX = [
  { label: 'Crème diplomate vanille', count: 2, color: '#F7E7B4', detail: 'Choux Shell + Crème Diplomate (only the cream).' },
  { label: 'Crème diplomate au caramel beurre salé', count: 2, color: '#C9895B', detail: 'Choux Shell + Crème Diplomate + Cœur au caramel beurre salé.' },
  { label: 'Crème diplomate chocolat', count: 2, color: '#6D4C41', detail: 'Choux Shell + Crème Diplomate Chocolat.' },
];

export default function Welcome() {
  const { user } = useAuth();
  return (
    <PageShell className="home">
      <Hero user={user} />
      <Marquee items={['Tiramisu Oreo', 'Spéculoos', 'Choco Crunch', 'Choux à la crème', 'Fait main', 'Chantilly mascarpone']} />
      <LayersScroll />
      <Duo />
      <BuilderTeaser />
      <ChouxSection />
    </PageShell>
  );
}

// ---------------------------------------------------------------------- Hero
function Hero({ user }) {
  const { ready } = useIntro();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section className="hero" ref={ref}>
      <motion.div className="hero-copy" style={{ y: titleY, opacity: fade }}>
        <motion.span
          className="eyebrow"
          initial={{ opacity: 0, y: 12 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, ease: ease.out, delay: 0.1 }}
        >
          Bakery · Choux & tiramisus
        </motion.span>
        <h1 className="hero-title">
          <SplitText text="Atelier" delay={0.15} />
          <SplitText text="*Parsine*" delay={0.28} className="hero-title-2" />
        </h1>
        <motion.p
          className="hero-lead"
          initial={{ opacity: 0, y: 18 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease: ease.out, delay: 0.7 }}
        >
          Des tiramisus en pot et des choux garnis de crème diplomate.
        </motion.p>
        <motion.div
          className="hero-actions"
          initial={{ opacity: 0, y: 18 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 1, ease: ease.out, delay: 0.85 }}
        >
          <Magnetic>
            <Link to="/catalogue" className="btn btn-dark btn-large" data-cursor="Carte">
              Découvrir la carte
            </Link>
          </Magnetic>
          <Link to="/atelier" className="link-arrow">Monter mon tiramisu</Link>
          {!user && <Link to="/login" className="link-quiet">Se connecter</Link>}
        </motion.div>
      </motion.div>

      <div className="hero-visual">
        <ParallaxImage src={heroPhotos.speculos} alt="Tiramisu spéculoos de l’atelier" className="arch arch-a" onMount delay={0.2} amount={8} />
        <ParallaxImage src={heroPhotos.oreo} alt="Tiramisu Oreo de l’atelier" className="arch arch-b" onMount delay={0.38} amount={16} />
        <motion.div
          className="hero-seal"
          initial={{ scale: 0, rotate: -40 }}
          animate={ready ? { scale: 1, rotate: 0 } : {}}
          transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 1 }}
        >
          <RotatingSeal size={132} />
        </motion.div>
      </div>

      <motion.div
        className="hero-scroll"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ delay: 1.4, duration: 1 }}
        style={{ opacity: fade }}
      >
        <span>Défiler</span>
        <span className="hero-scroll-line" />
      </motion.div>
    </section>
  );
}

// -------------------------------------------------------- Couches au scroll
function LayersScroll() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // Le défilement verse les couches une à une, puis les sépare.
  const rawLevel = useTransform(scrollYProgress, [0.04, 0.6], [0, OREO_380.length]);
  const level = useSpring(rawLevel, { stiffness: 120, damping: 26, mass: 0.5 });
  const rawExplode = useTransform(scrollYProgress, [0.66, 0.9], [0, 1]);
  const explode = useSpring(rawExplode, { stiffness: 80, damping: 18, mass: 0.6 });
  const [active, setActive] = useState(-1);
  const counter = useTransform(rawLevel, (v) => String(Math.min(7, Math.max(1, Math.ceil(v)))).padStart(2, '0'));

  return (
    <section className="layers-scroll" ref={ref}>
      <div className="layers-sticky">
        <div className="layers-copy">
          <span className="eyebrow">Anatomie · Tiramisu Oreo 380 ml</span>
          <SplitText as="h2" text="Le Tiramisu Oreo, *dans l’ordre.*" onView />
          <Reveal delay={0.2}>
            <p>
              Deux étages de boudoirs imbibés, un filet de chocolat, des éclats d’Oreo et
              une chantilly au mascarpone. Faites défiler pour remplir le pot, puis l’ouvrir.
            </p>
          </Reveal>
          <div className="layers-counter">
            <motion.span>{counter}</motion.span>
            <span>/ 07</span>
          </div>
        </div>
        <div className="layers-visual">
          <Tub steps={OREO_380} level={level} explode={explode} active={active} setActive={setActive} showLabels />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------- Les produits
const SHOWCASE = [
  { photo: heroPhotos.styledSpeculos, alt: 'Tiramisu Spéculoos', title: 'Tiramisu Spéculoos', info: 'Crème Lotus Biscoff, brisures, biscuit entier', price: '200 ml · 1 200 FCFA / 380 ml · 2 000 FCFA' },
  { photo: heroPhotos.styledOreo, alt: 'Tiramisu Oreo', title: 'Tiramisu Oreo', info: 'Filet de chocolat, éclats d’Oreo, Oreo entier', price: '200 ml · 1 200 FCFA / 380 ml · 2 000 FCFA' },
  { photo: heroPhotos.choux, alt: 'Boîte de 6 choux à la crème', title: 'Choux à la crème', info: 'Vanille, caramel beurre salé, chocolat', price: 'Boîte de 6 · 2 000 FCFA' },
];

function Duo() {
  return (
    <section className="duo">
      <div className="duo-head">
        <span className="eyebrow">La carte</span>
        <SplitText as="h2" text="Deux tiramisus, *une boîte de choux.*" onView />
      </div>
      <div className="duo-grid">
        {SHOWCASE.map((item, i) => (
          <Link key={item.title} to="/catalogue" className={`duo-card ${i === 1 ? 'duo-card--offset' : ''}`} data-cursor="Voir">
            <ParallaxImage src={item.photo} alt={item.alt} amount={10} delay={i * 0.1} />
            <div className="duo-caption">
              <span>0{i + 1}</span>
              <strong>{item.title}</strong>
              <small>{item.info}</small>
              <small className="duo-price">{item.price}</small>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ----------------------------------------------------------- Atelier teaser
function BuilderTeaser() {
  return (
    <section className="teaser">
      <div className="teaser-inner">
        <span className="eyebrow eyebrow-light">L’atelier de montage</span>
        <SplitText as="h2" text="Montez-le *vous-même.*" onView />
        <Reveal delay={0.15}>
          <p>Choisissez un parfum, puis déposez chaque couche dans le pot, dans l’ordre exact de la recette.</p>
        </Reveal>
        <Reveal delay={0.25}>
          <Magnetic>
            <Link to="/atelier" className="btn btn-light btn-large" data-cursor="Entrer">Entrer dans l’atelier</Link>
          </Magnetic>
        </Reveal>
      </div>
      <div className="teaser-stack" aria-hidden="true">
        <LiveTub steps={OREO_380} mode="loop" />
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Choux
function ChouxSection() {
  return (
    <section className="choux-section">
      <div className="choux-copy">
        <span className="eyebrow">Boîte de 6 · 2 000 FCFA</span>
        <SplitText as="h2" text="Six choux, *trois cœurs.*" onView />
        <Reveal delay={0.15}>
          <p>Deux choux de chaque parfum, saupoudrés de sucre glace.</p>
        </Reveal>
        <ul className="choux-flavours">
          {CHOUX.map((f, i) => (
            <Reveal as="li" key={f.label} delay={0.2 + i * 0.08}>
              <span className="choux-dot" style={{ background: f.color }} />
              <span>
                <strong>{f.label}</strong>
                <small>{f.detail}</small>
              </span>
            </Reveal>
          ))}
        </ul>
        <Reveal delay={0.45}>
          <Link to="/catalogue" className="btn btn-dark">Commander la boîte</Link>
        </Reveal>
      </div>
      <ParallaxImage className="choux-photo-frame" src={heroPhotos.choux} alt="Boîte de 6 choux à la crème, ouverte" amount={8} />
    </section>
  );
}
