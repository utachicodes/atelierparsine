import { useEffect, useRef, useState } from 'react';
import { LayoutGroup, animate, motion, useInView, useMotionValue, useTransform } from 'motion/react';
import api from '../api.js';
import { formatDate, formatPrice, labels, errorMessage } from '../utils/format.js';
import { PageShell, SplitText } from '../components/fx/fx.jsx';
import { spring } from '../lib/motion.js';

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
const emptyForm = {
  name: '', slug: '', category: 'TIRAMISU', format: 'POT_380ML',
  price: 2000, stock: 10, description: '',
};

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stocks, setStocks] = useState({});
  const [tab, setTab] = useState('products');
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [statsRes, productsRes, ordersRes] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/products'),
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
      setProducts((list) => list.map((p) => (p.id === product.id ? data : p)));
      setMessage(`Stock de « ${product.name} » mis à jour.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function toggleRupture(product) {
    try {
      const { data } = await api.patch(`/admin/products/${product.id}`, {
        stock: product.stock === 0 ? 10 : 0,
      });
      setProducts((list) => list.map((p) => (p.id === product.id ? data : p)));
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

  async function createProduct(event) {
    event.preventDefault();
    try {
      setError('');
      await api.post('/admin/products', { ...form, price: Number(form.price), stock: Number(form.stock) });
      setForm(emptyForm);
      setMessage('Produit ajouté à la carte.');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <PageShell className="page admin">
      <header className="page-head">
        <span className="eyebrow">Espace administration</span>
        <SplitText as="h1" text="Tableau de *bord.*" />
        <p className="page-lead">Gérez les stocks, les commandes et la carte.</p>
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
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Produit</th><th>Format</th><th>Prix</th><th>Stock</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name}{product.stock === 0 && <span className="stock-pill">Rupture</span>}</td>
                    <td>{labels[product.format]}</td>
                    <td>{formatPrice(product.price)}</td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        className="stock-input"
                        value={stocks[product.id] ?? product.stock}
                        onChange={(e) => setStocks({ ...stocks, [product.id]: e.target.value })}
                      />
                    </td>
                    <td className="table-actions">
                      <button type="button" className="btn btn-dark btn-small" onClick={() => saveStock(product)}>Enregistrer</button>
                      <button type="button" className="btn btn-outline btn-small" onClick={() => toggleRupture(product)}>
                        {product.stock === 0 ? 'Réapprovisionner' : 'Rupture de stock'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={createProduct} className="admin-form">
            <h2>Ajouter un produit</h2>
            <div className="form-grid">
              <label>Nom<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>Slug<input required pattern="[a-z0-9-]+" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="tiramisu-oreo-380" /></label>
              <label>Catégorie
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="TIRAMISU">Tiramisu</option><option value="CHOUX">Choux à la crème</option>
                </select>
              </label>
              <label>Format
                <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
                  <option value="POT_200ML">Pot 200 ml</option><option value="POT_380ML">Pot 380 ml</option><option value="BOX_6">Boîte de 6</option>
                </select>
              </label>
              <label>Prix (FCFA)<input required type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
              <label>Stock<input required type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label>
              <label className="full">Description<textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            </div>
            <button type="submit" className="btn btn-dark">Ajouter à la carte</button>
          </form>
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
