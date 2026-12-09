import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../utils/format.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.password !== form.confirm) {
      return setError('Les deux mots de passe ne correspondent pas.');
    }
    setBusy(true);
    setError('');
    try {
      await register(form.name, form.email, form.password);
      navigate('/catalogue', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">Bienvenue dans l’atelier</span>
        <h1>Créer mon compte</h1>
        <p className="auth-subtitle">Votre panier et vos commandes vous attendent.</p>

        <form onSubmit={handleSubmit} className="form">
          <label>
            Votre nom
            <input
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Prénom Nom"
            />
          </label>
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
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="8 caractères minimum"
            />
          </label>
          <label>
            Confirmer le mot de passe
            <input
              type="password"
              required
              minLength={8}
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              placeholder="Répétez le mot de passe"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            {busy ? 'Création…' : 'Créer mon compte'}
          </button>
        </form>

        <div className="auth-links">
          <span>Déjà inscrit ?</span>
          <Link to="/login">Se connecter</Link>
        </div>
      </div>
    </section>
  );
}
