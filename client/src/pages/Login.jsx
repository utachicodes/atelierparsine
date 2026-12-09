import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../utils/format.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password);
      // On retourne à la page demandée avant la connexion, ou à la carte.
      navigate(location.state?.from || '/catalogue', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">Heureux de vous revoir</span>
        <h1>Connexion</h1>
        <p className="auth-subtitle">Retrouvez votre panier et vos commandes.</p>

        {location.state?.from && (
          <p className="auth-notice">Connectez-vous pour accéder à « {location.state.from} ».</p>
        )}
        {location.state?.reset && (
          <p className="form-success">Mot de passe mis à jour, vous pouvez vous connecter.</p>
        )}

        <form onSubmit={handleSubmit} className="form">
          <label>
            Email
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="vous@exemple.com"
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Votre mot de passe"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            {busy ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/forgot-password">Mot de passe oublié ?</Link>
          <Link to="/register">Créer un compte</Link>
        </div>

        <div className="demo-box">
          <strong>Comptes de démonstration</strong>
          <span>Client : client@atelierparisine.fr / Client123!</span>
          <span>Admin : admin@atelierparisine.fr / Admin123!</span>
        </div>
      </div>
    </section>
  );
}
