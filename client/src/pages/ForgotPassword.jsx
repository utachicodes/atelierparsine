import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { errorMessage } from '../utils/format.js';

// BONUS DE PRÉSENTATION : pas d'e-mail à configurer, le lien s'affiche ici.
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setLink('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      setLink(data.devResetLink || ''); // undefined si l'email n'existe pas
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <span className="eyebrow">On vous aide à revenir</span>
        <h1>Mot de passe oublié ?</h1>
        <p className="auth-subtitle">
          Indiquez votre email : nous générons un lien de réinitialisation valable 15 minutes.
        </p>

        <form onSubmit={handleSubmit} className="form">
          <label>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            {busy ? 'Génération…' : 'Générer un lien'}
          </button>
        </form>

        {message && <p className="form-success">{message}</p>}
        {link && (
          <div className="dev-link-box">
            <strong>Mode démo — lien à copier :</strong>
            <a href={link}>{link}</a>
            <small>En production, ce lien serait envoyé par e-mail (jamais affiché ici).</small>
          </div>
        )}

        <div className="auth-links">
          <Link to="/login">← Retour à la connexion</Link>
        </div>
      </div>
    </section>
  );
}
