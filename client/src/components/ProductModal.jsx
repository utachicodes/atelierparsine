import { useEffect, useState } from 'react';
import { formatPrice, labels, errorMessage } from '../utils/format.js';
import TiramisuAnimation from './TiramisuAnimation.jsx';
import ChouxAnimation from './ChouxAnimation.jsx';

// Fenêtre détaillée : c'est ici que vivent les animations de couches.
export default function ProductModal({ product, onClose, onAdd }) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  const outOfStock = product.stock === 0;

  // Empêche le scroll de la page pendant que la fenêtre est ouverte.
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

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
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer">×</button>

        <header className="modal-header">
          <span className="tag">{labels[product.format]}</span>
          <h2>{product.name}</h2>
          <p>{product.description}</p>
        </header>

        {product.layers ? (
          product.category === 'CHOUX'
            ? <ChouxAnimation layers={product.layers} />
            : <TiramisuAnimation layers={product.layers} />
        ) : (
          <p className="anim-intro">Les photos détaillées arrivent bientôt.</p>
        )}

        <footer className="modal-footer">
          <div>
            <strong className="price">{formatPrice(product.price)}</strong>
            <span className="stock-line">
              {outOfStock ? 'Rupture de stock' : `${product.stock} disponibles`}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={outOfStock}
            onClick={handleAdd}
          >
            {added ? 'Ajouté ✓' : 'Ajouter au panier'}
          </button>
        </footer>
        {error && <p className="form-error">{error}</p>}
      </div>
    </div>
  );
}
