import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { formatPrice, labels, errorMessage, productTitle } from '../utils/format.js';
import Tub from './tiramisu/Tub.jsx';
import { ChouxBox, ChouCut, expandChoux } from './choux/Choux.jsx';
import { lockScroll } from '../lib/lenis.js';
import { ease, spring } from '../lib/motion.js';
import { productPhoto } from '../lib/media.js';

// Fiche produit : panneau qui monte depuis le bas, avec la vue éclatée.
export default function ProductModal({ product, onClose, onAdd }) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  const outOfStock = product.stock === 0;
  const photo = productPhoto(product);

  useEffect(() => {
    lockScroll(true);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { lockScroll(false); window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  async function handleAdd() {
    try {
      setError('');
      await onAdd(product.id);
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <motion.div
      className="modal-backdrop"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.1 } }}
    >
      <motion.div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
        initial={{ y: '100%' }}
        animate={{ y: '0%' }}
        exit={{ y: '100%', transition: { duration: 0.55, ease: ease.inOut } }}
        transition={{ duration: 0.9, ease: ease.out }}
        data-lenis-prevent
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer" data-cursor="Fermer">
          <span /><span />
        </button>

        <div className="modal-grid">
          <div className="modal-stage">
            {product.category === 'CHOUX'
              ? <ChouxStage layers={product.layers} photo={photo} name={product.name} />
              : <TiramisuStage layers={product.layers} />}
          </div>

          <aside className="modal-side">
            <span className="eyebrow">{labels[product.category]} · {labels[product.format]}</span>
            <h2>{productTitle(product.name)}</h2>
            <p className="modal-desc">{product.description}</p>
            {photo && product.category !== 'CHOUX' && (
              <figure className="modal-photo">
                <img src={photo} alt={`${product.name}, photo de l’atelier`} />
                <figcaption>Photo de l’atelier</figcaption>
              </figure>
            )}

            <div className="modal-buy">
              <div>
                <strong className="price price-large">{formatPrice(product.price)}</strong>
                <span className={`stock-line ${outOfStock ? 'is-out' : ''}`}>
                  {outOfStock ? 'Rupture de stock · Out of stock' : `${product.stock} en stock`}
                </span>
              </div>
              <motion.button
                type="button"
                className="btn btn-dark"
                disabled={outOfStock}
                onClick={handleAdd}
                whileTap={{ scale: 0.96 }}
              >
                {outOfStock ? 'Épuisé' : added ? 'Ajouté au panier' : 'Ajouter au panier'}
              </motion.button>
            </div>
            {error && <p className="form-error">{error}</p>}
          </aside>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ Tiramisu
function TiramisuStage({ layers }) {
  const steps = layers?.steps || [];
  const level = useMotionValue(0);
  const explode = useMotionValue(0);
  const [exploded, setExploded] = useState(false);
  const [active, setActive] = useState(-1);
  const run = useRef(0);

  // On remplit la barquette couche par couche, puis on l'ouvre.
  async function pour() {
    const id = ++run.current;
    setExploded(false);
    await animate(explode, 0, { duration: 0.4, ease: ease.inOut });
    level.set(0);
    await new Promise((r) => setTimeout(r, 400));
    if (id !== run.current) return;
    await animate(level, steps.length, { duration: steps.length * 0.95, ease: 'linear' });
    if (id !== run.current) return;
    await new Promise((r) => setTimeout(r, 500));
    if (id !== run.current) return;
    go(1);
  }

  function go(target) {
    setExploded(target === 1);
    level.stop();
    level.set(steps.length);
    animate(explode, target, target === 1 ? spring.layer : { type: 'spring', stiffness: 90, damping: 18 });
  }

  useEffect(() => {
    pour();
    return () => { run.current += 1; };
  }, [layers]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tiramisu-stage">
      <div className="stage-toolbar">
        <button type="button" className="chip chip-ghost" onClick={() => { run.current += 1; go(exploded ? 0 : 1); }}>
          {exploded ? 'Refermer' : 'Séparer les couches'}
        </button>
        <button type="button" className="chip chip-ghost" onClick={pour}>Remplir à nouveau</button>
      </div>
      {layers?.intro && <p className="stage-intro">{layers.intro}</p>}
      <Tub steps={steps} level={level} explode={explode} active={active} setActive={setActive} />
      <ol className="layer-list">
        {steps.map((s, i) => (
          <li
            key={i}
            className={active === i ? 'is-active' : ''}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(-1)}
          >
            <span className="layer-list-dot" style={{ background: s.color }} />
            <span className="layer-list-num">{String(i + 1).padStart(2, '0')}</span>
            <span>
              <strong>{s.label}</strong>
              <small>{s.detail}</small>
            </span>
          </li>
        ))}
      </ol>
      {layers?.note && <p className="stage-note">{layers.note}</p>}
    </div>
  );
}

// --------------------------------------------------------------------- Choux
function ChouxStage({ layers, photo, name }) {
  const fillings = layers?.fillings || [];
  if (photo) return <ChouxPhoto layers={layers} photo={photo} name={name} />;
  const choux = expandChoux(fillings);
  const [selected, setSelected] = useState(0);
  const chosen = choux[selected];

  return (
    <div className="choux-stage">
      <p className="stage-intro">{layers?.intro}</p>
      <div className="choux-stage-grid">
        <ChouxBox fillings={fillings} selected={selected} onSelect={setSelected} />
        <div className="choux-cut-wrap">
          <ChouCut key={selected} filling={chosen} open />
          <motion.div
            key={`t-${selected}`}
            className="choux-caption"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: ease.out, delay: 0.25 }}
          >
            <span className="eyebrow">Chou {selected + 1} / 6</span>
            <strong>{chosen?.label}</strong>
            <small>{chosen?.detail}</small>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// Boîte de choux avec sa photo : la photo, puis les trois parfums.
function ChouxPhoto({ layers, photo, name }) {
  const fillings = layers?.fillings || [];
  return (
    <div className="choux-stage">
      <motion.img
        className="choux-photo"
        src={photo}
        alt={name}
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, ease: ease.out }}
      />
      <ul className="choux-flavours">
        {fillings.map((f) => (
          <li key={f.label}>
            <span className="choux-dot" style={{ background: f.color }} />
            <span>
              <strong>{f.label}</strong>
              {f.detail && <small>{f.detail}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
