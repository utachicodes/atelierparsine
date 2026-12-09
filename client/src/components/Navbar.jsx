import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { ease, spring } from '../lib/motion.js';
import { lockScroll } from '../lib/lenis.js';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();

  // La barre se cache quand on descend, réapparaît dès qu'on remonte.
  useMotionValueEvent(scrollY, 'change', (v) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(v > prev && v > 160);
    setScrolled(v > 24);
  });

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => { lockScroll(open); }, [open]);

  function handleLogout() {
    logout();
    navigate('/');
  }

  const links = [
    { to: '/catalogue', label: 'La carte' },
    { to: '/atelier', label: 'L’atelier' },
    { to: '/commandes', label: 'Mes commandes' },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  return (
    <>
      <motion.header
        className={`navbar ${scrolled ? 'is-scrolled' : ''}`}
        animate={{ y: hidden && !open ? '-110%' : '0%' }}
        transition={{ duration: 0.6, ease: ease.out }}
      >
        <Link to="/" className="brand" aria-label="Atelier Parsine, accueil">
          <span className="brand-mono mono-mark" aria-hidden="true" />
          <span className="brand-word">Atelier <em>Parsine</em></span>
        </Link>

        <nav className="nav-links" aria-label="Navigation principale">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className="nav-link">
              <span data-text={link.label}>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <NavLink to="/panier" className="nav-cart" aria-label={`Panier, ${cart.count} article(s)`}>
            <svg className="nav-cart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Z M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
            <span className="nav-cart-text">Panier</span>
            <motion.span
              key={cart.count}
              className="nav-cart-count"
              initial={{ scale: 0.4 }}
              animate={{ scale: 1 }}
              transition={spring.snappy}
            >
              {cart.count}
            </motion.span>
          </NavLink>
          {user ? (
            <button type="button" className="nav-user" onClick={handleLogout} title="Se déconnecter">
              <span className="nav-avatar">{user.name.charAt(0)}</span>
              <span className="nav-user-text">Déconnexion</span>
            </button>
          ) : (
            <Link to="/login" className="btn btn-dark btn-small nav-login">Connexion</Link>
          )}
          <button
            type="button"
            className={`nav-burger ${open ? 'is-open' : ''}`}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={open}
          >
            <span /><span />
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.8, ease: ease.inOut }}
          >
            <nav>
              {[...links, { to: '/panier', label: `Panier (${cart.count})` }].map((link, i) => (
                <div className="split-mask" key={link.to}>
                  <motion.div
                    initial={{ y: '110%' }}
                    animate={{ y: '0%' }}
                    exit={{ y: '110%' }}
                    transition={{ duration: 0.8, ease: ease.out, delay: 0.25 + i * 0.07 }}
                  >
                    <Link to={link.to}>{link.label}</Link>
                  </motion.div>
                </div>
              ))}
            </nav>
            <div className="mobile-menu-foot">
              {user ? (
                <button type="button" className="btn btn-light" onClick={handleLogout}>Déconnexion</button>
              ) : (
                <Link to="/login" className="btn btn-light">Connexion</Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
