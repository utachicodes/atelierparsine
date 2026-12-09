import { formatPrice, labels } from '../utils/format.js';
import { PotArt, ChouxArt } from './ProductArt.jsx';

export default function ProductCard({ product, onOpen, onAdd }) {
  const outOfStock = product.stock === 0;

  return (
    <article className="product-card">
      <div className="product-visual" onClick={() => onOpen(product)}>
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} />
        ) : product.category === 'CHOUX' ? (
          <ChouxArt fillings={product.layers?.fillings} compact />
        ) : (
          <PotArt steps={product.layers?.steps} compact />
        )}
        {outOfStock && <span className="stock-badge">Rupture de stock · Out of stock</span>}
      </div>

      <div className="product-info">
        <span className="tag">{labels[product.format]}</span>
        <h3>{product.name}</h3>
        <p className="product-desc">{product.description}</p>

        <div className="product-bottom">
          <strong className="price">{formatPrice(product.price)}</strong>
          <div className="product-actions">
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => onOpen(product)}
            >
              Voir les couches
            </button>
            <button
              type="button"
              className="btn btn-primary btn-small"
              disabled={outOfStock}
              onClick={() => onAdd(product)}
            >
              {outOfStock ? 'Épuisé' : '+ Panier'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
