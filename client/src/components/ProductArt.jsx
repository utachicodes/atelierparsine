// Illustrations CSS pures : elles servent de substitut aux photos que
// AtelierParsine enverra plus tard. Dès qu'une image est fournie, le produit
// l'affiche à la place (voir ProductCard).

export function PotArt({ steps = [], active = -1, onLayerClick, compact = false }) {
  // La première couche de la recette est en bas du pot : on inverse l'ordre d'affichage.
  const ordered = steps.map((step, index) => ({ ...step, index })).reverse();
  const display = ordered.length ? ordered : [
    { label: 'Boudoir', detail: '', color: '#C9A46A', index: 0 },
    { label: 'Crème mascarpone', detail: '', color: '#FFF1DC', index: 1 },
    { label: 'Chocolat', detail: '', color: '#5D4037', index: 2 },
  ];

  return (
    <div className={`pot-art ${compact ? 'pot-art--compact' : ''}`}>
      <div className="pot-lid"><span>AtelierParsine</span></div>
      <div className="pot-body">
        <div className="pot-glass">
          {display.map((step) => (
            <button
              type="button"
              key={step.index}
              className={`pot-layer ${active === step.index ? 'is-active' : ''}`}
              style={{
                background: step.color,
                flexGrow: step.label.toLowerCase().includes('boudoir') ? 1.15 : 1,
              }}
              onClick={() => onLayerClick?.(step.index)}
              aria-label={`Couche ${step.index + 1} : ${step.label}`}
            >
              {!compact && <span className="pot-layer-index">{step.index + 1}</span>}
            </button>
          ))}
        </div>
        <div className="pot-shine" />
      </div>
      <div className="pot-band">TIRAMISU</div>
      <div className="pot-shadow" />
    </div>
  );
}

export function ChouxArt({ fillings = [], selected = -1, onSelect, compact = false }) {
  // 2 choux par parfum = 6 choux dans la boîte.
  const choux = fillings.flatMap((filling, fillingIndex) =>
    Array.from({ length: filling.count || 0 }, (_, i) => ({
      ...filling,
      fillingIndex,
      index: fillingIndex * 2 + i,
    })),
  );
  const display = choux.length ? choux : [{ index: 0, fillingIndex: 0, color: '#F7E7B4' }];

  return (
    <div className={`choux-art ${compact ? 'choux-art--compact' : ''}`}>
      <div className="choux-box">
        <div className="choux-grid">
          {display.map((chou) => (
            <button
              type="button"
              key={chou.index}
              className={`chou ${selected === chou.index ? 'is-active' : ''}`}
              onClick={() => onSelect?.(chou.index)}
              aria-label={`Chou ${chou.index + 1}`}
            >
              <span className="chou-shell" />
              <span className="chou-cream" style={{ background: chou.color }} />
              {chou.fillingIndex === 2 && <span className="chou-heart" />}
            </button>
          ))}
        </div>
        <div className="choux-box-label">AtelierParsine · 6 choux</div>
      </div>
      <div className="pot-shadow" />
    </div>
  );
}
