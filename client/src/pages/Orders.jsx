import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api.js';
import { formatDate, formatPrice, labels, errorMessage } from '../utils/format.js';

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
    <section className="page narrow">
      <div className="page-heading">
        <span className="eyebrow">Votre histoire gourmande</span>
        <h1>Mes commandes</h1>
        <p>Retrouvez ici toutes les commandes passées depuis votre compte.</p>
      </div>

      {location.state?.placed && (
        <p className="form-success">Merci ! Votre commande n°{location.state.placed} est enregistrée.</p>
      )}
      {loading && <div className="page-loading">Chargement de vos commandes…</div>}
      {error && <p className="form-error">{error}</p>}

      {!loading && orders.length === 0 && (
        <div className="empty-state">
          <p>Vous n’avez pas encore passé de commande.</p>
          <Link to="/catalogue" className="btn btn-primary">Voir la carte</Link>
        </div>
      )}

      <div className="orders-list">
        {orders.map((order) => (
          <article key={order.id} className="order-card">
            <header>
              <div>
                <strong>Commande n°{order.id}</strong>
                <span className="muted">Passée le {formatDate(order.createdAt)}</span>
              </div>
              <span className={`status status-${order.status.toLowerCase()}`}>
                {labels[order.status]}
              </span>
            </header>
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
          </article>
        ))}
      </div>
    </section>
  );
}
