import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { LayoutGroup, animate, motion, useInView, useMotionValue, useTransform } from 'motion/react';
import api from '../api.js';
import { formatDate, formatPrice, labels, errorMessage } from '../utils/format.js';
import { PageShell, SplitText } from '../components/fx/fx.jsx';
import { spring } from '../lib/motion.js';
import { productPhoto } from '../lib/media.js';
import ProductEditor from '../components/admin/ProductEditor.jsx';
import { ProductVisualMini } from '../components/admin/ProductThumb.jsx';

// Chiffre qui compte jusqu'à sa valeur quand il entre à l'écran.
function CountUp({ value, format = (v) => v }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(Math.round(v)));
  useEffect(() => {
    if (!inView) return undefined;
    const c = animate(mv, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [inView, value, mv]);
  return <motion.strong ref={ref}>{text}</motion.strong>;
}

const statuses = ['PENDING', 'CONFIRMED', 'READY', 'DELIVERED', 'CANCELLED'];

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stocks, setStocks] = useState({});
  const [tab, setTab] = useState('products');
  const [editing, setEditing] = useState(null); // null | 'new' | produit
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [statsRes, productsRes, ordersRes] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/products'),
      api.get('/admin/orders'),
    ]);
    setStats(statsRes.data);
    setProducts(productsRes.data);
    setOrders(ordersRes.data);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  async function saveStock(product) {
    try {
      setError('');
      const stock = Number(stocks[product.id] ?? product.stock);
      const { data } = await api.patch(`/admin/products/${product.id}`, { stock });
      setProducts((list) => list.map((p) => (p.id === product.id ? { ...p, ...data } : p)));
      setStocks(({ [product.id]: _, ...rest }) => rest);
      flash(`Stock de « ${product.name} » : ${stock}.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function toggleRupture(product) {
    try {
      const { data } = await api.patch(`/admin/products/${product.id}`, {
        stock: product.stock === 0 ? 10 : 0,
      });
      setProducts((list) => list.map((p) => (p.id === product.id ? { ...p, ...data } : p)));
      setStocks(({ [product.id]: _, ...rest }) => rest);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function setStatus(order, status) {
    try {
      await api.patch(`/admin/orders/${order.id}/status`, { status });
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function flash(text) {
    setError('');
    setMessage(text);
    clearTimeout(flash.t);
    flash.t = setTimeout(() => setMessage(''), 4000);
  }

  function onSaved(saved, created) {
    setProducts((list) => (created
      ? [...list, { ...saved, orderCount: 0 }]
      : list.map((p) => (p.id === saved.id ? { ...p, ...saved } : p))));
    setEditing(null);
    flash(created ? `« ${saved.name} » ajouté à la carte.` : `« ${saved.name} » enregistré.`);
    if (created) api.get('/admin/stats').then(({ data }) => setStats(data)).catch(() => {});
  }

  function onRemoved(product, result) {
    setProducts((list) => (result.archived
      ? list.map((p) => (p.id === product.id ? { ...p, ...result.product } : p))
      : list.filter((p) => p.id !== product.id)));
    setEditing(null);
    flash(result.archived ? `« ${product.name} » retiré de la carte (archivé).` : `« ${product.name} » supprimé.`);
    api.get('/admin/stats').then(({ data }) => setStats(data)).catch(() => {});
  }

  async function restore(product) {
    try {
      const { data } = await api.patch(`/admin/products/${product.id}`, { archived: false });
      setProducts((list) => list.map((p) => (p.id === product.id ? { ...p, ...data } : p)));
      flash(`« ${product.name} » est de nouveau à la carte. Pensez à remettre du stock.`);
      api.get('/admin/stats').then(({ data: st }) => setStats(st)).catch(() => {});
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const live = products.filter((p) => !p.archived);
  const archived = products.filter((p) => p.archived);

  return (
    <PageShell className="page admin">
      <header className="page-head">
        <span className="eyebrow">Espace administration</span>
        <SplitText as="h1" text="Tableau de *bord.*" />
        <p className="page-lead">Produits, photos, stocks et commandes.</p>
      </header>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card"><span>Clients</span><CountUp value={stats.users} /></div>
          <div className="stat-card"><span>Produits</span><CountUp value={stats.products} /></div>
          <div className="stat-card"><span>Commandes</span><CountUp value={stats.orders} /></div>
          <div className="stat-card stat-card--accent"><span>Chiffre d’affaires</span><CountUp value={stats.revenue} format={formatPrice} /></div>
        </div>
      )}

      <LayoutGroup id="admin-tabs">
        <div className="pills tabs">
          {[['products', 'Produits & stocks'], ['orders', 'Commandes']].map(([key, label]) => (
            <button key={key} type="button" className={`pill ${tab === key ? 'is-active' : ''}`} onClick={() => setTab(key)}>
              {tab === key && <motion.span layoutId="pill-bg" className="pill-bg" transition={spring.ui} />}
              <span className="pill-label">{label}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>

      {message && <p className="form-success">{message}</p>}
      {error && <p className="form-error">{error}</p>}

      {tab === 'products' && (
        <>
          <div className="admin-toolbar">
            <p className="muted">{live.length} produit(s) à la carte. Cliquez sur « Modifier » pour changer la photo, le nom, le prix ou supprimer.</p>
            <button type="button" className="btn btn-dark" onClick={() => setEditing('new')}>+ Ajouter un produit</button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Produit</th><th>Format</th><th>Prix</th><th>Stock</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {live.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="product-cell">
                        <ProductVisualMini product={product} photo={productPhoto(product)} />
                        <span>
                          {product.name}
                          {product.stock === 0 && <span className="stock-pill">Rupture</span>}
                        </span>
                      </div>
                    </td>
                    <td>{labels[product.format]}</td>
                    <td>{formatPrice(product.price)}</td>
                    <td>
                      <div className="stock-cell">
                        <input
                          type="number"
                          min="0"
                          className="stock-input"
                          aria-label={`Stock de ${product.name}`}
                          value={stocks[product.id] ?? product.stock}
                          onChange={(e) => setStocks({ ...stocks, [product.id]: e.target.value })}
                          onKeyDown={(e) => e.key === 'Enter' && saveStock(product)}
                        />
                        {stocks[product.id] !== undefined && Number(stocks[product.id]) !== product.stock && (
                          <button type="button" className="btn btn-dark btn-small" onClick={() => saveStock(product)}>OK</button>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn-outline btn-small" onClick={() => toggleRupture(product)}>
                          {product.stock === 0 ? 'Remettre 10 en stock' : 'Mettre en rupture'}
                        </button>
                        <button type="button" className="btn btn-dark btn-small" onClick={() => setEditing(product)}>Modifier</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {archived.length > 0 && (
            <section className="admin-archived">
              <h2>Retirés de la carte</h2>
              <p className="muted">Ces produits ne sont plus visibles par les clients mais restent dans l’historique des commandes.</p>
              <ul>
                {archived.map((product) => (
                  <li key={product.id}>
                    <div className="product-cell">
                      <ProductVisualMini product={product} photo={productPhoto(product)} />
                      <span>{product.name}<small className="muted block">{labels[product.format]} · {formatPrice(product.price)}</small></span>
                    </div>
                    <button type="button" className="btn btn-outline btn-small" onClick={() => restore(product)}>Remettre à la carte</button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <AnimatePresence>
            {editing && (
              <ProductEditor
                key={editing === 'new' ? 'new' : editing.id}
                product={editing === 'new' ? null : editing}
                onClose={() => setEditing(null)}
                onSaved={onSaved}
                onRemoved={onRemoved}
              />
            )}
          </AnimatePresence>
        </>
      )}

      {tab === 'orders' && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>N°</th><th>Client</th><th>Date</th><th>Articles</th><th>Total</th><th>Statut</th></tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id}</td>
                  <td>{order.user.name}<small className="muted block">{order.user.email}</small></td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>{order.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                  <td>{formatPrice(order.total)}</td>
                  <td>
                    <select className={`status-select status-${order.status.toLowerCase()}`} value={order.status} onChange={(e) => setStatus(order, e.target.value)}>
                      {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
