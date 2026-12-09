import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { errorMessage } from '../utils/format.js';
import AuthLayout, { Field } from '../components/AuthLayout.jsx';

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
      <AuthLayout eyebrow="Réinitialisation" title="Lien *invalide.*" subtitle="Ce lien ne contient pas de jeton de réinitialisation.">
        <div className="auth-links"><Link to="/forgot-password">Demander un nouveau lien →</Link></div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout eyebrow="Presque terminé" title="Nouveau *mot de passe.*" subtitle="Choisissez un mot de passe d’au moins 8 caractères.">
      <form onSubmit={handleSubmit} className="form">
        <Field label="Nouveau mot de passe" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label="Confirmer" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-dark btn-full" disabled={busy}>
          {busy ? 'Mise à jour…' : 'Enregistrer le nouveau mot de passe'}
        </button>
      </form>
      <div className="auth-links"><Link to="/login">← Retour à la connexion</Link></div>
    </AuthLayout>
  );
}
