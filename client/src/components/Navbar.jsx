import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        <span className="brand-mark">AP</span>
        <span className="brand-text">
          <strong>AtelierParsine</strong>
          <small>Choux & tiramisus</small>
        </span>
      </Link>

      <nav className="nav-links">
        <NavLink to="/catalogue">La carte</NavLink>
        <NavLink to="/commandes">Mes commandes</NavLink>
        {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        <NavLink to="/panier" className="cart-link">
          Mon panier {cart.count > 0 && <span className="cart-count">{cart.count}</span>}
        </NavLink>
        {user ? (
          <>
            <span className="nav-user">Bonjour, {user.name.split(' ')[0]}</span>
            <button type="button" className="btn btn-ghost btn-small" onClick={handleLogout}>
              Déconnexion
            </button>
          </>
        ) : (
          <NavLink to="/login" className="btn btn-primary btn-small">Connexion</NavLink>
        )}
      </nav>
    </header>
  );
}
