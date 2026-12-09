import { Link } from 'react-router-dom';
import { SplitText } from './fx/fx.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <SplitText as="p" className="footer-title" text="À *bientôt.*" onView />
        <Link to="/catalogue" className="footer-cta" data-cursor="Carte">
          Voir la carte <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="footer-grid">
        <div>
          <span className="footer-label">L’atelier</span>
          <p>Choux à la crème et tiramisus en pot.</p>
        </div>
        <div>
          <span className="footer-label">Formats</span>
          <p>Pot 380 ml : 2 000 FCFA<br />Pot 200 ml : 1 200 FCFA<br />Boîte de 6 choux : 2 000 FCFA</p>
        </div>
        <div>
          <span className="footer-label">Navigation</span>
          <p>
            <Link to="/catalogue">La carte</Link><br />
            <Link to="/panier">Panier</Link><br />
            <Link to="/commandes">Mes commandes</Link>
          </p>
        </div>
      </div>

      <div className="footer-word" aria-hidden="true">Atelier Parsine</div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Atelier Parsine</span>
              </div>
    </footer>
  );
}
