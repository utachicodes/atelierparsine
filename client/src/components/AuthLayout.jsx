import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { PageShell, SplitText } from './fx/fx.jsx';
import { ease } from '../lib/motion.js';

// Mise en page partagée des écrans de connexion : photo plein cadre à gauche,
// formulaire à droite. La photo se dévoile comme un rideau puis se pose.
export default function AuthLayout({ eyebrow, title, subtitle, photo = '/images/styled-oreo.jpg', caption, children }) {
  return (
    <PageShell className="auth">
      <div className="auth-visual">
        <motion.div
          className="auth-photo"
          initial={{ clipPath: 'inset(0 0 100% 0)' }}
          animate={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 1.3, ease: ease.inOut, delay: 0.3 }}
        >
          <motion.img
            src={photo}
            alt=""
            initial={{ scale: 1.3 }}
            animate={{ scale: 1.04 }}
            transition={{ duration: 2.2, ease: ease.out, delay: 0.3 }}
          />
        </motion.div>
        <Link to="/" className="auth-brand" aria-label="Retour à l’accueil">
          <span className="mono-mark" aria-hidden="true" />
          <span>Atelier <em>Parsine</em></span>
        </Link>
        <motion.p
          className="auth-caption"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: ease.out, delay: 1.1 }}
        >
          {caption || 'Tiramisu Oreo, pot de 380 ml.'}
        </motion.p>
      </div>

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
