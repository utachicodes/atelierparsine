import { useState } from 'react';
import { motion } from 'motion/react';
import { formatPrice, labels, productTitle } from '../utils/format.js';
import ProductVisual from './ProductVisual.jsx';
import { ease, spring } from '../lib/motion.js';

export default function ProductCard({ product, onOpen, onAdd, index = 0 }) {
  const outOfStock = product.stock === 0;
  const [state, setState] = useState('idle'); // idle | busy | added

  async function handleAdd(e) {
    e.stopPropagation();
    if (state !== 'idle') return;
    setState('busy');
    try {
      await onAdd(product.id);
      setState('added');
      setTimeout(() => setState('idle'), 1600);
    } catch {
      setState('idle');
    }
  }

  return (
    <motion.article
      layout
      className={`product-card ${outOfStock ? 'is-out' : ''}`}
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.25 } }}
      transition={{ duration: 0.9, ease: ease.out, delay: index * 0.06, layout: spring.ui }}
    >
      <button
        type="button"
        className="product-visual"
        onClick={() => onOpen(product)}
        data-cursor={product.category === 'CHOUX' ? 'Ouvrir' : 'Couches'}
        aria-label={`Voir le détail de ${product.name}`}
      >
        <ProductVisual product={product} />
        <span className="product-format">{labels[product.format]}</span>
        {outOfStock && <span className="stock-badge">Rupture de stock · Out of stock</span>}
      </button>

      <div className="product-info">
        <div className="product-line">
          <h3>{productTitle(product.name)}</h3>
          <strong className="price">{formatPrice(product.price)}</strong>
        </div>
        <p className="product-desc">{product.description}</p>
        <div className="product-actions">
          <button type="button" className="link-arrow" onClick={() => onOpen(product)}>
            {product.category === 'CHOUX' ? 'Voir les garnitures' : 'Voir les couches'}
          </button>
          <motion.button
            type="button"
            className={`btn btn-dark btn-small add-btn is-${state}`}
            disabled={outOfStock}
            onClick={handleAdd}
            whileTap={{ scale: 0.95 }}
          >
            <span className="add-btn-label">
              {outOfStock ? 'Épuisé' : state === 'added' ? 'Ajouté' : state === 'busy' ? '…' : 'Ajouter'}
            </span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
