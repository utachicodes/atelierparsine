import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../utils/format.js';
import AuthLayout, { Field } from '../components/AuthLayout.jsx';

// Comptes créés par le seed (server/prisma/seed.js).
const DEMO = [
  { role: 'Cliente', title: 'Compte client', email: 'client@atelierparsine.fr', password: 'Client123!', hint: 'Carte, panier, commandes' },
  { role: 'Admin', title: 'Compte administratrice', email: 'admin@atelierparsine.fr', password: 'Admin123!', hint: 'Stocks, ruptures, statuts' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState('');

  async function signIn(email, password) {
    setBusy(true);
    setError('');
    try {
      const user = await login(email, password);
      const fallback = user.role === 'ADMIN' ? '/admin' : '/catalogue';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      setDemoBusy('');
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    signIn(form.email, form.password);
  }

  // Un clic : les identifiants "se tapent" dans le formulaire, puis connexion.
  async function enterDemo(account) {
    if (busy) return;
    setDemoBusy(account.email);
    setForm({ email: '', password: '' });
    for (let i = 1; i <= account.email.length; i += 2) {
      setForm({ email: account.email.slice(0, i), password: '' });
      await sleep(12);
    }
    setForm({ email: account.email, password: '' });
    for (let i = 1; i <= account.password.length; i += 1) {
      setForm({ email: account.email, password: account.password.slice(0, i) });
      await sleep(22);
    }
    await sleep(160);
    signIn(account.email, account.password);
  }

  return (
    <AuthLayout
      eyebrow="Heureux de vous revoir"
      title="Bon retour à *l’atelier.*"
      subtitle="Retrouvez votre panier et suivez vos commandes."
    >
      <div className="demo-accounts">
        <span className="demo-kicker">Comptes de démonstration · un clic pour entrer</span>
        <div className="demo-grid">
          {DEMO.map((account) => (
            <motion.button
              key={account.email}
              type="button"
              className={`demo-card ${demoBusy === account.email ? 'is-busy' : ''}`}
              onClick={() => enterDemo(account)}
              disabled={busy}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              data-cursor="Entrer"
            >
              <span className="demo-role">{account.role}</span>
              <strong>{account.title}</strong>
              <code>{account.email}</code>
              <code>{account.password}</code>
              <small>{account.hint}</small>
              <span className="demo-go" aria-hidden="true">→</span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="auth-divider"><span>ou avec votre compte</span></div>

      {location.state?.from && (
        <p className="auth-notice">Connectez-vous pour accéder à « {location.state.from} ».</p>
      )}
      {location.state?.reset && (
        <p className="form-success">Mot de passe mis à jour, vous pouvez vous connecter.</p>
      )}

      <form onSubmit={handleSubmit} className="form">
        <Field label="Email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field label="Mot de passe" type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-dark btn-full" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>

      <div className="auth-links">
        <Link to="/forgot-password">Mot de passe oublié ?</Link>
        <Link to="/register">Créer un compte →</Link>
      </div>
    </AuthLayout>
  );
}
