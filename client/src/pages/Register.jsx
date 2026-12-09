import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../utils/format.js';
import AuthLayout, { Field } from '../components/AuthLayout.jsx';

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

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <AuthLayout
      eyebrow="Bienvenue dans l’atelier"
      title="Créer *mon compte.*"
      subtitle="Votre panier et vos commandes vous attendent."
      photo="/images/styled-speculoos.jpg"
      caption="« Une petite pause douce, prête à partager. »"
    >
      <form onSubmit={handleSubmit} className="form">
        <Field label="Votre nom" required minLength={2} autoComplete="name" value={form.name} onChange={set('name')} />
        <Field label="Email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
        <div className="form-row">
          <Field label="Mot de passe (8+)" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} />
          <Field label="Confirmer" type="password" required minLength={8} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn btn-dark btn-full" disabled={busy}>
          {busy ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
      <div className="auth-links">
        <span>Déjà inscrit ?</span>
        <Link to="/login">Se connecter →</Link>
      </div>
    </AuthLayout>
  );
}
