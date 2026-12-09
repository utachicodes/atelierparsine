import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import api from '../api.js';
import { errorMessage } from '../utils/format.js';
import AuthLayout, { Field } from '../components/AuthLayout.jsx';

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
    <AuthLayout
      eyebrow="On vous aide à revenir"
      title="Mot de passe *oublié ?*"
      subtitle="Indiquez votre email : nous générons un lien de réinitialisation valable 15 minutes."
    >
      <form onSubmit={handleSubmit} className="form">
        <Field label="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-dark btn-full" disabled={busy}>
          {busy ? 'Génération…' : 'Générer un lien'}
        </button>
      </form>

      {message && <p className="form-success">{message}</p>}
      <AnimatePresence>
        {link && (
          <motion.div className="dev-link-box" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <strong>Mode démo, lien à ouvrir :</strong>
            <a href={link}>{link}</a>
            <small>En production, ce lien serait envoyé par e-mail (jamais affiché ici).</small>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="auth-links">
        <Link to="/login">← Retour à la connexion</Link>
      </div>
    </AuthLayout>
  );
}
