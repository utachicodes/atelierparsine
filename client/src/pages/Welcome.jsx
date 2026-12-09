import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { PotArt, ChouxArt } from '../components/ProductArt.jsx';

export default function Welcome() {
  const { user, loading } = useAuth();
  // Étape 0 = accueil chaleureux, étape 1 = on demande enfin de se connecter.
  const [step, setStep] = useState(0);

  if (loading) return <div className="page-loading">Ouverture de l’atelier…</div>;
  if (user) return <Navigate to="/catalogue" replace />;

  return (
    <section className="welcome">
      <div className="welcome-copy">
        <span className="eyebrow">✦ AtelierParsine · fait maison</span>

        {step === 0 ? (
          <>
            <h1>Une petite pause douce, <em>prête à partager.</em></h1>
            <p className="welcome-lead">
              Bienvenue dans notre atelier. Ici, chaque tiramisu est monté couche par couche,
              et chaque choux est garni à la main. Prenez un moment, découvrez, puis faites-vous plaisir.
            </p>
            <div className="welcome-actions">
              <button type="button" className="btn btn-primary" onClick={() => setStep(1)}>
                Entrer dans l’atelier →
              </button>
              <Link to="/catalogue" className="text-link">Découvrir la carte sans compte</Link>
            </div>
          </>
        ) : (
          <div className="welcome-step-two">
            <h1>Faisons connaissance 💜</h1>
            <p className="welcome-lead">
              Créez votre compte pour retrouver votre panier et suivre vos commandes.
              Vous êtes déjà client ? Il vous suffit de vous connecter.
            </p>
            <div className="welcome-actions">
              <Link to="/register" className="btn btn-primary">Créer mon compte</Link>
              <Link to="/login" className="btn btn-secondary">J’ai déjà un compte</Link>
            </div>
            <button type="button" className="text-link" onClick={() => setStep(0)}>← Retour</button>
          </div>
        )}
      </div>

      <div className="welcome-art" aria-hidden="true">
        <div className="welcome-art-pot">
          <PotArt compact steps={[
            { label: 'Boudoir', color: '#C9A46A' },
            { label: 'Chantilly mascarpone', color: '#FFF8E7' },
            { label: 'Brisures d’Oreo', color: '#3B3B42' },
            { label: 'Crème mascarpone', color: '#FFF1DC' },
          ]} />
        </div>
        <div className="welcome-art-choux">
          <ChouxArt compact fillings={[
            { count: 2, color: '#F7E7B4' },
            { count: 2, color: '#6D4C41' },
            { count: 2, color: '#C9895B' },
          ]} />
        </div>
        <span className="sparkle sparkle-1">✦</span>
        <span className="sparkle sparkle-2">✧</span>
      </div>
    </section>
  );
}
