import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { errorMessage } from '../utils/format.js';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password });
      navigate('/login', { state: { reset: true } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <h1>Lien invalide</h1>
          <p className="auth-subtitle">Ce lien ne contient pas de jeton de réinitialisation.</p>
          <div className="auth-links"><Link to="/forgot-password">Demander un nouveau lien</Link></div>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">Presque terminé</span>
        <h1>Nouveau mot de passe</h1>
        <p className="auth-subtitle">Choisissez un mot de passe d’au moins 8 caractères.</p>

        <form onSubmit={handleSubmit} className="form">
          <label>
            Nouveau mot de passe
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label>
            Confirmer
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            {busy ? 'Mise à jour…' : 'Enregistrer le nouveau mot de passe'}
          </button>
        </form>
        <div className="auth-links"><Link to="/login">← Retour à la connexion</Link></div>
      </div>
    </section>
  );
}
