import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice, errorMessage } from '../utils/format.js';

export default function Cart() {
  const { cart, update, remove, checkout } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function changeQuantity(productId, quantity) {
    try {
      setError('');
      await update(productId, quantity);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function handleCheckout() {
    setBusy(true);
    setError('');
    try {
      const order = await checkout();
      navigate('/commandes', { state: { placed: order.id } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <section className="page narrow">
        <div className="empty-state">
          <h1>Votre panier</h1>
          <p>Connectez-vous pour retrouver votre panier et passer commande.</p>
          <Link to="/login" className="btn btn-primary">Se connecter</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page narrow">
      <div className="page-heading">
        <span className="eyebrow">Vos douceurs</span>
        <h1>Mon panier</h1>
        <p>{cart.count} article{cart.count > 1 ? 's' : ''} dans votre panier.</p>
      </div>

      {cart.items.length === 0 ? (
        <div className="empty-state">
          <p>Votre panier est vide pour le moment.</p>
          <Link to="/catalogue" className="btn btn-primary">Découvrir la carte</Link>
        </div>
      ) : (
        <>
          <div className="cart-list">
            {cart.items.map((item) => (
              <article key={item.id} className="cart-item">
                <div className="cart-item-visual">
                  {item.imageUrl
                    ? <img src={item.imageUrl} alt={item.name} />
                    : <span className="cart-emoji">🍮</span>}
                </div>
                <div className="cart-item-info">
                  <strong>{item.name}</strong>
                  <span className="muted">{formatPrice(item.price)} l’unité · {item.stock} en stock</span>
                  <div className="quantity-control">
                    <button type="button" onClick={() => changeQuantity(item.productId, item.quantity - 1)} aria-label="Diminuer">−</button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      aria-label="Augmenter"
                    >+</button>
                  </div>
                </div>
                <div className="cart-item-end">
                  <strong className="price">{formatPrice(item.subtotal)}</strong>
                  <button type="button" className="text-link danger" onClick={() => remove(item.productId)}>
                    Retirer
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="cart-summary">
            <div>
              <span>Total</span>
              <strong className="price price-large">{formatPrice(cart.total)}</strong>
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="button" className="btn btn-primary btn-full" onClick={handleCheckout} disabled={busy}>
              {busy ? 'Validation…' : 'Passer commande'}
            </button>
            <small>Le stock est décrémenté automatiquement après validation.</small>
          </div>
        </>
      )}
    </section>
  );
}
