// Vue "éclatée" d'un tiramisu, inspirée de la maquette adjastuff.jpeg :
// chaque couche est un disque séparé, relié par une ligne pointillée à son nom.

function textureOf(label) {
  const text = label.toLowerCase();
  if (text.includes('boudoir')) return 'boudoir';
  if (text.includes('feuilletine') || text.includes('croustillant')) return 'crunch';
  if (text.includes('chocolat')) return 'chocolate';
  if (text.includes('oreo') || text.includes('spéculoos')) return 'cookie';
  return 'cream';
}

export default function ExplodedTiramisu({ steps = [], active, setActive, exploded, play }) {
  // La recette est donnée du bas vers le haut : on inverse pour afficher
  // la première couche en bas de la pile, comme dans un vrai pot.
  const ordered = steps.map((step, index) => ({ ...step, index })).reverse();

  return (
    <div className={`exploded ${exploded ? 'is-exploded' : ''}`} key={play}>
      {ordered.map((step, position) => {
        const texture = textureOf(step.label);
        const isActive = active === step.index;

        return (
          <div className="exploded-row" key={step.index} style={{ '--i': position }}>
            <button
              type="button"
              className={`exploded-layer texture-${texture} ${isActive ? 'is-active' : ''}`}
              style={{ background: step.color }}
              onMouseEnter={() => setActive(step.index)}
              onFocus={() => setActive(step.index)}
              onClick={() => setActive(step.index)}
              aria-label={`Couche ${step.index + 1} : ${step.label}`}
            >
              <span className="exploded-layer-number">{step.index + 1}</span>
            </button>

            <span className="exploded-dots" aria-hidden="true" />

            <button
              type="button"
              className={`exploded-label ${isActive ? 'is-active' : ''}`}
              onMouseEnter={() => setActive(step.index)}
              onFocus={() => setActive(step.index)}
              onClick={() => setActive(step.index)}
            >
              <strong>{step.label}</strong>
              {step.detail && <small>{step.detail}</small>}
            </button>
          </div>
        );
      })}
    </div>
  );
}
