import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import api from '../api.js';
import { formatDate, formatPrice, labels, errorMessage } from '../utils/format.js';
import { PageShell, SplitText } from '../components/fx/fx.jsx';
import { ease } from '../lib/motion.js';

const FLOW = ['PENDING', 'CONFIRMED', 'READY', 'DELIVERED'];

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = useLocation();

  useEffect(() => {
    api.get('/orders')
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageShell className="page narrow">
      <header className="page-head">
        <span className="eyebrow">Votre histoire gourmande</span>
        <SplitText as="h1" text="Mes *commandes.*" />
      </header>

      {location.state?.placed && (
        <motion.p className="form-success" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          Merci ! Votre commande n°{location.state.placed} est enregistrée.
        </motion.p>
      )}
      {loading && <div className="page-loading">Chargement de vos commandes…</div>}
      {error && <p className="form-error">{error}</p>}

      {!loading && orders.length === 0 && (
        <div className="empty-state">
          <p>Vous n’avez pas encore passé de commande.</p>
          <Link to="/catalogue" className="btn btn-dark">Voir la carte</Link>
        </div>
      )}

      <div className="orders-list">
        {orders.map((order, i) => {
          const step = FLOW.indexOf(order.status);
          const cancelled = order.status === 'CANCELLED';
          return (
            <motion.article
              key={order.id}
              className="order-card"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: ease.out, delay: Math.min(i, 4) * 0.06 }}
            >
              <header>
                <div>
                  <strong>Commande n°{order.id}</strong>
                  <span className="muted">{formatDate(order.createdAt)}</span>
                </div>
                <span className={`status status-${order.status.toLowerCase()}`}>{labels[order.status]}</span>
              </header>

              {!cancelled && (
                <ol className="timeline" style={{ '--progress': step / (FLOW.length - 1) }}>
                  {FLOW.map((s, k) => (
                    <li key={s} className={k <= step ? 'is-done' : ''}><span />{labels[s]}</li>
                  ))}
                </ol>
              )}

              <ul>
                {order.items.map((item) => (
                  <li key={item.id}>
                    <span>{item.quantity} × {item.productName}</span>
                    <span>{formatPrice(item.unitPrice * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <footer>
                <span>Total</span>
                <strong className="price">{formatPrice(order.total)}</strong>
              </footer>
            </motion.article>
          );
        })}
      </div>
    </PageShell>
  );
}
