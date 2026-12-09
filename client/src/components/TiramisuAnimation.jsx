import { useEffect, useState } from 'react';
import ExplodedTiramisu from './ExplodedTiramisu.jsx';

// Animation principale : les couches sont d'abord assemblées, puis se séparent
// une par une, chaque disque étant relié à son nom par une ligne pointillée.
export default function TiramisuAnimation({ layers }) {
  const steps = layers?.steps || [];
  const [active, setActive] = useState(-1);
  const [exploded, setExploded] = useState(false);
  const [play, setPlay] = useState(0);

  // À l'ouverture (et à chaque "Rejouer"), on remonte la pile puis on l'éclate.
  useEffect(() => {
    setActive(-1);
    setExploded(false);
    const timer = setTimeout(() => setExploded(true), 250);
    return () => clearTimeout(timer);
  }, [layers, play]);

  function replay() {
    setPlay((n) => n + 1); // nouvelle key -> l'animation CSS repart de zéro
  }

  return (
    <div className="tiramisu-anim">
      <div className="anim-toolbar">
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => setExploded((value) => !value)}
        >
          {exploded ? '⇣ Réassembler' : '⇡ Éclater les couches'}
        </button>
        <button type="button" className="btn btn-primary btn-small" onClick={replay}>
          ↻ Rejouer
        </button>
      </div>

      <p className="anim-intro">{layers?.intro}</p>

      <ExplodedTiramisu
        steps={steps}
        active={active}
        setActive={setActive}
        exploded={exploded}
        play={play}
      />

      {layers?.note && <p className="anim-note">✦ {layers.note}</p>}
      {active >= 0 && (
        <p className="active-chip">Couche {active + 1} · {steps[active]?.label}</p>
      )}
    </div>
  );
}
