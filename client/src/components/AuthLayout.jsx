import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { PageShell, SplitText } from './fx/fx.jsx';
import { ease } from '../lib/motion.js';

// Mise en page partagée des écrans de connexion : le logo en haut, le formulaire centré.
export default function AuthLayout({ eyebrow, title, subtitle, children }) {
  return (
    <PageShell className="auth">
      <Link to="/" className="auth-brand" aria-label="Retour à l’accueil">
        <span className="mono-mark" aria-hidden="true" />
        <span>Atelier <em>Parsine</em></span>
      </Link>

      <div className="auth-panel">
        <div className="auth-inner">
          <Link to="/" className="auth-back">← Accueil</Link>
          <span className="eyebrow">{eyebrow}</span>
          <SplitText as="h1" text={title} delay={0.35} />
          {subtitle && (
            <motion.p
              className="auth-subtitle"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: ease.out, delay: 0.6 }}
            >
              {subtitle}
            </motion.p>
          )}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: ease.out, delay: 0.7 }}
          >
            {children}
          </motion.div>
        </div>
      </div>
    </PageShell>
  );
}

// Champ avec étiquette flottante.
export function Field({ label, ...props }) {
  return (
    <label className="field">
      <input placeholder=" " {...props} />
      <span>{label}</span>
    </label>
  );
}
