import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import api from '../api.js';
import Tub, { tubGeometry } from '../components/tiramisu/Tub.jsx';
import { layerKind } from '../components/tiramisu/layerKinds.js';
import { PageShell } from '../components/fx/fx.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { errorMessage, formatPrice, productTitle } from '../utils/format.js';
import { ease, prefersReducedMotion } from '../lib/motion.js';

// ---------------------------------------------------------------------------
// L'atelier de montage : on choisit un parfum et un format, puis on dépose
// chaque couche dans le pot, dans l'ordre exact de la recette (données du seed).
// Chaque dépôt : l'interface s'efface, un grand mot apparaît derrière le pot,
// la couche tombe et s'écrase, puis l'interface revient avec la couche nommée.
// ---------------------------------------------------------------------------

const FLAVORS = [
  { key: 'oreo', label: 'Oreo' },
  { key: 'speculos', label: 'Spéculoos' },
  { key: 'choco-crunch', label: 'Choco Crunch' },
];
const FORMATS = [
  { key: '380', label: '380 ml', ml: 380 },
  { key: '200', label: '200 ml', ml: 200 },
];

const WORDS = {
  boudoir: 'boudoirs', drizzle: 'filet', crumbs: 'éclats',
  cream: 'chantilly', crunch: 'croustillant', topping: 'finition',
};
const SHORT = {
  boudoir: 'Boudoirs', drizzle: 'Filet', crumbs: 'Éclats',
  cream: 'Chantilly', crunch: 'Crunch', topping: 'Finition',
};
const ACTIONS = {
  boudoir: 'Poser les boudoirs', drizzle: 'Verser le filet', crumbs: 'Parsemer les éclats',
  cream: 'Étaler la chantilly', crunch: 'Ajouter le croustillant', topping: 'Finir le dessus',
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const wordColor = (c) => (/^#f/i.test(c) ? '#C4A28F' : c);

function useSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export default function Atelier() {
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const reduced = prefersReducedMotion();

  const [products, setProducts] = useState([]);
  const [flavor, setFlavor] = useState('oreo');
  const [format, setFormat] = useState('380');
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [word, setWord] = useState(null);
  const [phase, setPhase] = useState('build'); // build | receipt | served
  const [autoplay, setAutoplay] = useState(false);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.get('/products', { params: { category: 'TIRAMISU' } })
      .then(({ data }) => setProducts(data.filter((p) => p.category === 'TIRAMISU')))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const product = products.find((p) => p.slug === `tiramisu-${flavor}-${format}`);
  const steps = useMemo(() => product?.layers?.steps || [], [product]);
  const n = steps.length;
  const geo = useMemo(() => tubGeometry(steps, false), [steps]);
  const level = useMotionValue(0);
  const kinds = geo.kinds || [];

  // Prix affiché : compte jusqu'à la nouvelle valeur quand le format change.
  const priceMv = useMotionValue(0);
  const priceText = useTransform(priceMv, (v) => formatPrice(Math.round(v / 10) * 10));
  useEffect(() => {
    if (!product) return undefined;
    const c = animate(priceMv, product.price, { duration: 0.65, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [product, priceMv]);

  const reset = useCallback(() => {
    level.stop(); level.set(0);
    setCount(0); setPhase('build'); setWord(null); setPouring(false); setBusy(false); setError('');
  }, [level]);

  // Changer de recette repart d'un pot vide.
  useEffect(() => { reset(); }, [flavor, format, reset]);

  const addNext = useCallback(async () => {
    if (busy || phase !== 'build' || count >= n) return;
    const step = steps[count];
    const kind = kinds[count];
    setBusy(true);
    setWord({ text: WORDS[kind], color: wordColor(step.color) });
    setPouring(true);
    await wait(reduced ? 0 : 260);
    // On verse : le jet ou la pluie remplit la partie de la barquette.
    if (reduced) level.set(count + 1);
    else await animate(level, count + 1, { duration: kind === 'drizzle' ? 1.2 : 1.6, ease: [0.45, 0, 0.55, 1] });
    setCount((c) => c + 1);
    await wait(reduced ? 50 : 250);
    setPouring(false);
    setWord(null);
    await wait(reduced ? 0 : 420);
    setBusy(false);
    if (count + 1 === n) {
      await wait(250);
      setPhase('receipt');
      setAutoplay(false);
    }
  }, [busy, phase, count, n, steps, kinds, reduced, level]);

  // Lecture automatique : une couche toutes les 700 ms jusqu'au récapitulatif.
  useEffect(() => {
    if (!autoplay || busy || phase !== 'build' || count >= n) return undefined;
    const t = setTimeout(addNext, count === 0 ? 300 : 700);
    return () => clearTimeout(t);
  }, [autoplay, busy, phase, count, n, addNext]);

  function togglePlay() {
    if (phase !== 'build') {
      reset();
      setTimeout(() => setAutoplay(true), 1200);
      return;
    }
    setAutoplay((v) => !v);
  }

  async function placeOrder() {
    if (!user) {
      navigate('/login', { state: { from: '/atelier' } });
      return;
    }
    setAdding(true);
    setError('');
    try {
      await add(product.id);
      setPhase('served');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  const served = phase === 'served';
  const outOfStock = product?.stock === 0;
  const active = Math.min(count, n - 1);

  return (
    <PageShell className={`atelier ${pouring ? 'is-pouring' : ''} is-${phase}`}>
      {/* ------------------------------------------------------- En-tête */}
      <header className="atelier-head">
        <Link to="/" className="atelier-brand" aria-label="Retour à l’accueil">
          <span className="mono-mark" aria-hidden="true" />
          <span>Atelier <em>Parsine</em></span>
        </Link>

        <ol className="atelier-bars fx" aria-label="Progression">
          {steps.map((s, i) => (
            <li key={i} className={i < count ? 'is-done' : i === count && phase === 'build' ? 'is-current' : ''}>
              <span className="bar"><motion.span initial={false} animate={{ scaleX: i < count ? 1 : 0 }} transition={{ duration: 0.8, ease: ease.out }} /></span>
              <small title={SHORT[kinds[i]]}>{String(i + 1).padStart(2, '0')}</small>
            </li>
          ))}
        </ol>

        <div className="atelier-right">
          <span className="atelier-counter fx">{phase === 'build' && count < n ? `Couche ${count + 1} sur ${n}` : 'Pot complet'}</span>
          <motion.span className="atelier-price">{priceText}</motion.span>
          <button type="button" className="text-btn" onClick={togglePlay} aria-label={autoplay ? 'Mettre en pause' : 'Tout verser automatiquement'} title={autoplay ? 'Mettre en pause' : 'Tout verser automatiquement'}>
            {autoplay ? (
              <svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12" /></svg>
            ) : (
              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" /></svg>
            )}
            <span className="text-btn-label">{autoplay ? 'Pause' : 'Tout verser'}</span>
          </button>
          <button type="button" className="text-btn" onClick={() => { setAutoplay(false); reset(); }} disabled={count === 0 && phase === 'build'} aria-label="Vider le pot et recommencer" title="Vider le pot et recommencer">
            <svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4" /></svg>
            <span className="text-btn-label">Recommencer</span>
          </button>
          <Link to="/catalogue" className="atelier-back" aria-label="Quitter l’atelier, retour à la carte">Quitter</Link>
        </div>
      </header>

      {/* ------------------------------------------------------ Recette */}
      <div className="atelier-picker fx">
        <div className="picker-group" role="group" aria-labelledby="pick-flavor">
        <span className="picker-label" id="pick-flavor">Parfum</span>
        <div className="seg">
          {FLAVORS.map((f) => (
            <button key={f.key} type="button" className={flavor === f.key ? 'is-active' : ''} onClick={() => setFlavor(f.key)} disabled={busy}>
              {flavor === f.key && <motion.span layoutId="seg-flavor" className="seg-bg" />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>
        </div>
        <div className="picker-group" role="group" aria-labelledby="pick-format">
        <span className="picker-label" id="pick-format">Format</span>
        <div className="seg">
          {FORMATS.map((f) => (
            <button key={f.key} type="button" className={format === f.key ? 'is-active' : ''} onClick={() => setFormat(f.key)} disabled={busy}>
              {format === f.key && <motion.span layoutId="seg-format" className="seg-bg" />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>
        </div>
        {phase === 'build' && count === 0 && (
          <p className="atelier-hint">
            Versez les couches <strong>dans l’ordre de la recette</strong> : cliquez sur le bouton à côté du pot, ou sur le pot lui-même.
          </p>
        )}
      </div>

      {/* -------------------------------------------------------- Scène */}
      <Stage
        key={`${flavor}-${format}`}
        steps={steps}
        geo={geo}
        level={level}
        kinds={kinds}
        count={count}
        active={active}
        phase={phase}
        word={served ? { text: 'bon appétit', color: '#5C1A24', wide: true } : word}
        ml={FORMATS.find((f) => f.key === format).ml}
        onAdd={addNext}
        busy={busy}
        reduced={reduced}
        product={product}
      />

      {/* ------------------------------------------------- Récapitulatif */}
      <AnimatePresence>
        {phase !== 'build' && product && (
          <motion.aside
            className="receipt"
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ opacity: { duration: 0.6 }, x: { duration: 0.8, ease: ease.out } }}
          >
            <motion.div layout transition={{ duration: 0.6, ease: ease.out }}>
              <AnimatePresence mode="wait" initial={false}>
                {!served ? (
                  <motion.div key="sum" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
                    <span className="receipt-kicker">Récapitulatif</span>
                    <h3>Votre tiramisu, <em>monté.</em></h3>
                    <ul>
                      <li><span>{productTitle(product.name)}</span><span>{FORMATS.find((f) => f.key === format).label}</span></li>
                      {steps.map((s, i) => (
                        <li key={i}><span>{String(i + 1).padStart(2, '0')} · {s.label}</span><span>oui</span></li>
                      ))}
                    </ul>
                    <div className="receipt-total"><span>Total</span><strong>{formatPrice(product.price)}</strong></div>
                    {error && <p className="form-error">{error}</p>}
                    <button type="button" className="btn btn-dark btn-full" onClick={placeOrder} disabled={outOfStock || adding}>
                      {outOfStock ? 'Rupture de stock · Out of stock' : adding ? 'Ajout…' : user ? 'Ajouter au panier →' : 'Se connecter pour commander →'}
                    </button>
                  </motion.div>
                ) : (
                  <motion.div key="served" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
                    <span className="receipt-kicker">Panier · {productTitle(product.name)}</span>
                    <h3>C’est dans <em>votre panier.</em></h3>
                    <p className="receipt-text">
                      À l’atelier, on le montera exactement comme vous venez de le faire :
                      dans le même ordre.
                    </p>
                    <div className="receipt-progress"><span /></div>
                    <div className="receipt-actions">
                      <Link to="/panier" className="btn btn-dark btn-small">Voir le panier</Link>
                      <button type="button" className="link-arrow" onClick={reset}>En monter un autre</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.aside>
        )}
      </AnimatePresence>
    </PageShell>
  );
}

// ---------------------------------------------------------------------------

function Stage({ steps, geo, level, kinds, count, active, phase, word, ml, onAdd, busy, reduced, product }) {
  const boxRef = useRef(null);
  const { w, h } = useSize(boxRef);
  const n = steps.length;
  const building = phase === 'build';
  const served = phase === 'served';
  const pct = (y) => `${(y / (geo.H || 1)) * 100}%`;
  // Les couches fines (filet, éclats) sont proches : on écarte les étiquettes
  // d'au moins 40 px, et un trait coudé les relie à leur couche.
  const scale = h / (geo.H || 1);
  const labelY = [];
  const rowH = (i) => {
    const long = (steps[i]?.label || '').length > 30;
    return i === count - 1 ? (long ? 84 : 48) : (long ? 50 : 36);
  };
  for (let i = 0; i < count; i += 1) {
    const gap = ((rowH(i) + (i ? rowH(i - 1) : 0)) / 2 + 4) / (scale || 1);
    labelY[i] = i === 0 ? geo.bandMid(0) : Math.min(geo.bandMid(i), labelY[i - 1] - gap);
  }

  // Arc de sélection autour du pot : l'ingrédient actif à 155°, 18° par étape.
  const radius = h * 0.56;
  const cx = w / 2;
  const cy = h * 0.55;
  const arcPos = (i) => {
    const theta = ((155 + (i - active) * 18) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(theta), y: cy - radius * Math.sin(theta) };
  };
  const activePos = arcPos(active);
  // Niveau de remplissage : bord avant du dessus de la dernière couche posée.
  const fillTop = geo.levelY(count);
  const gaugeTop = geo.cupTop;
  const gaugeBottom = geo.baseY;

  return (
    <div className="atelier-stage">
      <motion.div
        className="stage-camera"
        initial={false}
        animate={served ? { scale: 1.32, y: '6%' } : { scale: 1, y: '0%' }}
        transition={{ duration: served ? 1.6 : 1.1, ease: [0.65, 0, 0.25, 1], delay: served ? 0.35 : 0 }}
      >
        {/* Grand mot derrière le pot */}
        <AnimatePresence>
          {word && (
            <motion.div
              key={word.text}
              className={`stage-word ${word.wide ? 'is-wide' : ''}`}
              style={{ color: word.color }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: word.wide ? 0.2 : 0.3, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: ease.out }}
            >
              {word.text}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="stage-box" ref={boxRef} style={{ aspectRatio: `${geo.VBW} / ${geo.H || 1}` }}>
          {n > 0 && (
            <Tub key={product?.id} steps={steps} level={level} />
          )}

          {/* Zone cliquable sur le pot */}
          {building && count < n && (
            <button type="button" className="stage-hit" onClick={onAdd} disabled={busy} aria-label={`Ajouter : ${steps[count]?.label}`} data-cursor="Déposer" />
          )}

          {/* Jauge en millilitres */}
          <div className="gauge fx" style={{ top: pct(gaugeTop), height: `calc(${pct(gaugeBottom)} - ${pct(gaugeTop)})` }}>
            <span className="gauge-label gauge-label--top">{ml} ml</span>
            {[0.25, 0.5, 0.75].map((t) => (
              <span key={t} className="gauge-tick" style={{ top: `${(1 - t) * 100}%` }}>
                <small>{Math.round(ml * t)}</small>
              </span>
            ))}
            <motion.span
              className="gauge-fill"
              initial={false}
              animate={{ height: `${((gaugeBottom - fillTop) / (gaugeBottom - gaugeTop || 1)) * 100}%` }}
              transition={{ duration: 0.9, ease: ease.out }}
            />
          </div>

          {/* Anatomie : une ligne par couche déposée */}
          <div className="anatomy fx">
            {steps.slice(0, count).map((s, i) => (
              <div key={i} className={`anatomy-row ${i === count - 1 ? 'is-new' : ''}`} style={{ top: pct(labelY[i]) }}>
                <svg className="anatomy-line" width="130" height="1" aria-hidden="true">
                  <motion.path
                    d={`M 0 ${(geo.bandMid(i) - labelY[i]) * scale} L 46 ${(geo.bandMid(i) - labelY[i]) * scale} L 84 0 L 130 0`}
                    fill="none" stroke="rgba(43, 20, 24, 0.35)" strokeWidth="1"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: ease.out }}
                  />
                </svg>
                <motion.span className="anatomy-text" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease: ease.out, delay: 0.1 }}>
                  <strong><i style={{ background: s.color }} />{s.label}</strong>
                  <small>{s.detail}</small>
                </motion.span>
              </div>
            ))}
          </div>

          {/* Arc des ingrédients */}
          {w > 0 && (
            <div className={`arc fx ${building ? '' : 'is-hidden'}`} aria-hidden={!building}>
              <span className="arc-line" style={{ width: radius * 2, height: radius * 2, left: cx - radius, top: cy - radius }} />
              {steps.map((s, i) => {
                const pos = arcPos(i);
                const offset = i - active;
                const hidden = offset < -2 || offset > 3 || pos.y < -40;
                const isActive = i === active && count < n;
                return (
                  <motion.button
                    type="button"
                    key={i}
                    className={`arc-item ${isActive ? 'is-active' : ''} ${i < count ? 'is-past' : ''}`}
                    initial={false}
                    animate={{ x: pos.x, y: pos.y, opacity: hidden ? 0 : i < count ? 0.5 : 1, scale: isActive ? 1 : 0.74 }}
                    transition={{ x: { duration: 0.9, ease: [0.22, 0.8, 0.24, 1] }, y: { duration: 0.9, ease: [0.22, 0.8, 0.24, 1] }, scale: { duration: 0.9, ease: [0.22, 0.8, 0.24, 1] }, opacity: { duration: 0.6 } }}
                    onClick={isActive ? onAdd : undefined}
                    tabIndex={isActive ? 0 : -1}
                    style={{ pointerEvents: hidden ? 'none' : undefined }}
                  >
                    <span className="arc-icon"><KindIcon kind={kinds[i]} /></span>
                    {!isActive && <span className="arc-label">{SHORT[kinds[i]]}</span>}
                  </motion.button>
                );
              })}

              {/* Carte de l'étape en cours, à gauche de l'icône active */}
              {count < n && (
                <motion.div
                  className="step-card"
                  initial={false}
                  animate={{ x: activePos.x - 44, y: activePos.y }}
                  transition={{ duration: 0.9, ease: [0.22, 0.8, 0.24, 1] }}
                >
                  <div className="step-card-anchor">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={count}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.35 }}
                    >
                      <span className="step-card-kicker">Couche {String(count + 1).padStart(2, '0')}</span>
                      <strong className="step-card-title"><i />{steps[count].label}</strong>
                      <small>{steps[count].detail}</small>
                      <button type="button" className="btn btn-dark btn-small" onClick={onAdd} disabled={busy}>
                        {ACTIONS[kinds[count]]} <span className="step-card-chip">{count + 1}/{n}</span>
                      </button>
                    </motion.div>
                  </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Mobile : carte sous le pot */}
      {building && count < n && (
        <div className="step-card-mobile fx">
          <span className="step-card-kicker">Couche {String(count + 1).padStart(2, '0')} / {n}</span>
          <strong>{steps[count].label}</strong>
          <button type="button" className="btn btn-dark btn-small" onClick={onAdd} disabled={busy}>{ACTIONS[kinds[count]]}</button>
        </div>
      )}
    </div>
  );
}

// Icônes au trait (24×24, épaisseur 1.4) pour chaque type de couche.
function KindIcon({ kind }) {
  const paths = {
    boudoir: <><rect x="4" y="5" width="4.5" height="14" rx="2.25" /><rect x="9.75" y="5" width="4.5" height="14" rx="2.25" /><rect x="15.5" y="5" width="4.5" height="14" rx="2.25" /></>,
    drizzle: <path d="M4 7c3 0 3 4 6 4s3-4 6-4 3 4 4 4M4 13c3 0 3 4 6 4s3-4 6-4 3 4 4 4" />,
    crumbs: <><circle cx="7" cy="8" r="1.6" /><circle cx="14" cy="6.5" r="1.2" /><circle cx="17" cy="12" r="1.8" /><circle cx="9.5" cy="14" r="2" /><circle cx="15" cy="17.5" r="1.2" /><circle cx="6" cy="17" r="1" /></>,
    cream: <path d="M5 15.5c0-4 3-6.5 7-6.5s7 2.5 7 6.5M8 15.5c0-2.2 1.8-3.6 4-3.6s4 1.4 4 3.6M4 18.5h16" />,
    crunch: <path d="M4 9l5-2 2 4-4 2zM13 6l6 1-1 4-5-1zM8 15l5-1 1 4-6 1zM15 14l4 1-1 4-3-2z" />,
    topping: <><circle cx="12" cy="12" r="4.2" /><circle cx="12" cy="12" r="2" /><path d="M3.5 12h2M18.5 12h2M12 3.5v2M12 18.5v2" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[kind] || paths.cream}</svg>;
}
