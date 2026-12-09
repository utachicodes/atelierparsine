import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice, errorMessage } from '../utils/format.js';
import { PageShell, SplitText, Magnetic } from '../components/fx/fx.jsx';
import Rolling from '../components/Rolling.jsx';
import { productPhoto } from '../lib/media.js';
import { ease, spring } from '../lib/motion.js';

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
      <PageShell className="page narrow">
        <div className="empty-state">
          <SplitText as="h1" text="Votre *panier.*" />
          <p>Connectez-vous pour retrouver votre panier et passer commande.</p>
          <Magnetic><Link to="/login" state={{ from: '/panier' }} className="btn btn-dark btn-large">Se connecter</Link></Magnetic>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell className="page">
      <header className="page-head">
        <span className="eyebrow">Vos douceurs · {cart.count} article{cart.count > 1 ? 's' : ''}</span>
        <SplitText as="h1" text="Mon *panier.*" />
      </header>

      {cart.items.length === 0 ? (
        <div className="empty-state">
          <p>Votre panier est vide pour le moment.</p>
          <div className="empty-actions">
            <Link to="/catalogue" className="btn btn-dark">Découvrir la carte</Link>
            <Link to="/atelier" className="link-arrow">Monter un tiramisu</Link>
          </div>
        </div>
      ) : (
        <div className="cart-layout">
          <motion.ul layout className="cart-list">
            <AnimatePresence initial={false}>
              {cart.items.map((item, i) => {
                const photo = productPhoto(item);
                return (
                  <motion.li
                    layout
                    key={item.id}
                    className="cart-item"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -60, transition: { duration: 0.35, ease: ease.inOut } }}
                    transition={{ duration: 0.8, ease: ease.out, delay: i * 0.05, layout: spring.ui }}
                  >
                    <div className="cart-thumb">
                      {photo ? <img src={photo} alt="" /> : <span className="mono-mark" aria-hidden="true" />}
                    </div>
                    <div className="cart-info">
                      <strong>{item.name}</strong>
                      <span className="muted">{formatPrice(item.price)} l’unité · {item.stock} en stock</span>
                      <button type="button" className="text-link danger" onClick={() => remove(item.productId)}>Retirer</button>
                    </div>
                    <div className="qty">
                      <button type="button" onClick={() => changeQuantity(item.productId, item.quantity - 1)} aria-label="Diminuer">−</button>
                      <Rolling value={item.quantity} />
                      <button type="button" onClick={() => changeQuantity(item.productId, item.quantity + 1)} disabled={item.quantity >= item.stock} aria-label="Augmenter">+</button>
                    </div>
                    <strong className="price cart-subtotal"><Rolling value={formatPrice(item.subtotal)} /></strong>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>

          <aside className="cart-summary">
            <span className="eyebrow">Récapitulatif</span>
            <div className="summary-row"><span>Articles</span><Rolling value={cart.count} /></div>
            <div className="summary-total">
              <span>Total</span>
              <strong className="price price-large"><Rolling value={formatPrice(cart.total)} /></strong>
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="button" className="btn btn-dark btn-full btn-large" onClick={handleCheckout} disabled={busy}>
              {busy ? 'Validation…' : 'Passer commande →'}
            </button>
            <small className="muted">Le stock est décrémenté automatiquement après validation.</small>
          </aside>
        </div>
      )}
    </PageShell>
  );
}
