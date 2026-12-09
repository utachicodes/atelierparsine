import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import api from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductModal from '../components/ProductModal.jsx';
import { PageShell, SplitText, Reveal } from '../components/fx/fx.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { errorMessage, labels } from '../utils/format.js';
import { spring } from '../lib/motion.js';

function Pills({ id, value, options, onChange }) {
  return (
    <LayoutGroup id={id}>
      <div className="pills" role="tablist">
        {options.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={value === key}
            className={`pill ${value === key ? 'is-active' : ''}`}
            onClick={() => onChange(key)}
          >
            {value === key && <motion.span layoutId="pill-bg" className="pill-bg" transition={spring.ui} />}
            <span className="pill-label">{label}</span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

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

  const visible = useMemo(() => products.filter((product) =>
    (category === 'ALL' || product.category === category) &&
    (format === 'ALL' || product.format === format),
  ), [products, category, format]);

  async function handleAdd(productId) {
    if (!user) {
      setSelected(null);
      navigate('/login', { state: { from: '/catalogue' } });
      throw new Error('auth');
    }
    await add(productId);
  }

  return (
    <PageShell className="page catalogue">
      <header className="page-head">
        <span className="eyebrow">La carte · {products.length || 7} douceurs</span>
        <SplitText as="h1" text="La *carte.*" />
        <Reveal delay={0.3}>
          <p className="page-lead">
            Touchez un dessert pour voir ce qu’il contient.
            Ou <Link to="/atelier" className="inline-link">montez-le vous-même dans l’atelier →</Link>
          </p>
        </Reveal>
      </header>

      <div className="filters">
        <Pills
          id="cat"
          value={category}
          onChange={setCategory}
          options={[['ALL', 'Tout'], ['TIRAMISU', 'Tiramisus'], ['CHOUX', 'Choux à la crème']]}
        />
        <Pills
          id="fmt"
          value={format}
          onChange={setFormat}
          options={['ALL', 'POT_380ML', 'POT_200ML', 'BOX_6'].map((v) => [v, v === 'ALL' ? 'Tous formats' : labels[v]])}
        />
      </div>

      {loading && (
        <div className="product-grid">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="product-skeleton" />)}
        </div>
      )}
      {error && <p className="form-error">{error}</p>}
      {!loading && visible.length === 0 && (
        <p className="empty-state">Aucun produit ne correspond à ces filtres.</p>
      )}

      <motion.div layout className="product-grid">
        <AnimatePresence mode="popLayout">
          {visible.map((product, i) => (
            <ProductCard
              key={product.id}
              index={i}
              product={product}
              onOpen={setSelected}
              onAdd={handleAdd}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {selected && (
          <ProductModal
            key={selected.id}
            product={selected}
            onClose={() => setSelected(null)}
            onAdd={handleAdd}
          />
        )}
      </AnimatePresence>
    </PageShell>
  );
}
