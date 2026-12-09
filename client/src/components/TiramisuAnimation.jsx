import { useEffect, useState } from 'react';
import { PotArt } from './ProductArt.jsx';

// Animation "vue éclatée" d'un tiramisu : à gauche le pot, à droite les couches.
export default function TiramisuAnimation({ layers }) {
  const steps = layers?.steps || [];
  const [active, setActive] = useState(-1);
  const [play, setPlay] = useState(0);

  useEffect(() => setActive(-1), [layers]);

  function replay() {
    setActive(-1);
    setPlay((n) => n + 1); // changer la key relance l'animation CSS des lignes
  }

  return (
    <div className="animation-grid">
      <section className="anim-panel anim-panel--visual">
        <h3>Le pot, vu de l’extérieur</h3>
        <p className="anim-hint">Survolez une couche à droite pour l’éclairer ici.</p>
        <PotArt steps={steps} active={active} onLayerClick={setActive} />
        {active >= 0 && (
          <p className="active-chip">Couche {active + 1} · {steps[active]?.label}</p>
        )}
      </section>

      <section className="anim-panel">
        <div className="anim-panel-head">
          <h3>Les couches, une par une</h3>
          <button type="button" className="btn btn-ghost btn-small" onClick={replay}>
            ↻ Rejouer
          </button>
        </div>
        <p className="anim-intro">{layers?.intro}</p>

        <ol className="layer-list" key={play}>
          {steps.map((step, index) => (
            <li
              key={index}
              className={`layer-item ${active === index ? 'is-active' : ''}`}
              style={{ '--delay': `${index * 70}ms` }}
              onMouseEnter={() => setActive(index)}
              onClick={() => setActive(index)}
            >
              <span className="layer-dot" style={{ background: step.color }} />
              <span className="layer-text">
                <strong>{step.label}</strong>
                {step.detail && <small>{step.detail}</small>}
              </span>
              <span className="layer-number">{String(index + 1).padStart(2, '0')}</span>
            </li>
          ))}
        </ol>

        {layers?.note && <p className="anim-note">✦ {layers.note}</p>}
      </section>
    </div>
  );
}
