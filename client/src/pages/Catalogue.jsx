import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductModal from '../components/ProductModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { errorMessage, labels } from '../utils/format.js';

export default function Catalogue() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('ALL');
  const [format, setFormat] = useState('ALL');
  const [selected, setSelected] = useState(null);

  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/products')
      .then(({ data }) => setProducts(data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  // useMemo évite de refiltrer la liste à chaque rendu inutile.
  const visible = useMemo(() => products.filter((product) =>
    (category === 'ALL' || product.category === category) &&
    (format === 'ALL' || product.format === format),
  ), [products, category, format]);

  async function handleAdd(productId) {
    if (!user) {
      setSelected(null);
      navigate('/login', { state: { from: '/catalogue' } });
      return;
    }
    await add(productId);
  }

  return (
    <section className="catalogue page">
      <div className="page-heading">
        <span className="eyebrow">La carte</span>
        <h1>Notre petite carte, <em>faite avec soin.</em></h1>
        <p>Cliquez sur un produit pour découvrir ses couches, puis ajoutez-le à votre panier.</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          {[['ALL', 'Tout'], ['TIRAMISU', 'Tiramisus'], ['CHOUX', 'Choux à la crème']].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip ${category === value ? 'is-active' : ''}`}
              onClick={() => setCategory(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="filter-group">
          {['ALL', 'POT_200ML', 'POT_380ML', 'BOX_6'].map((value) => (
            <button
              key={value}
              type="button"
              className={`chip ${format === value ? 'is-active' : ''}`}
              onClick={() => setFormat(value)}
            >
              {value === 'ALL' ? 'Tous les formats' : labels[value]}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="page-loading">Préparation de la vitrine…</div>}
      {error && <p className="form-error">{error}</p>}
      {!loading && visible.length === 0 && (
        <p className="empty-state">Aucun produit ne correspond à ces filtres.</p>
      )}

      <div className="product-grid">
        {visible.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onOpen={setSelected}
            onAdd={handleAdd}
          />
        ))}
      </div>

      {selected && (
        <ProductModal
          product={selected}
          onClose={() => setSelected(null)}
          onAdd={handleAdd}
        />
      )}
    </section>
  );
}
