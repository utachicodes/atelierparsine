import { useEffect, useState } from 'react';
import { ChouxArt } from './ProductArt.jsx';

// Animation "coupe transversale" des choux : 6 choux, 3 parfums, 2 de chaque.
export default function ChouxAnimation({ layers }) {
  const fillings = layers?.fillings || [];
  const [selected, setSelected] = useState(-1);

  // On reconstruit la liste des 6 choux pour retrouver la garniture de celui cliqué.
  const choux = fillings.flatMap((filling, fillingIndex) =>
    Array.from({ length: filling.count || 0 }, (_, i) => ({
      ...filling,
      index: fillingIndex * 2 + i,
    })),
  );

  useEffect(() => setSelected(-1), [layers]);
  const chosen = choux[selected];

  return (
    <div className="animation-grid">
      <section className="anim-panel anim-panel--visual">
        <h3>La boîte de 6</h3>
        <p className="anim-hint">Cliquez sur un choux pour voir son intérieur.</p>
        <ChouxArt fillings={fillings} selected={selected} onSelect={setSelected} />
      </section>

      <section className="anim-panel">
        <h3>Les trois garnitures</h3>
        <p className="anim-intro">{layers?.intro}</p>

        <ul className="filling-list">
          {fillings.map((filling, index) => (
            <li key={index} className="filling-item">
              <span className="layer-dot" style={{ background: filling.color }} />
              <span className="layer-text">
                <strong>{filling.label}</strong>
                <small>{filling.count} choux dans la boîte</small>
              </span>
            </li>
          ))}
        </ul>

        {chosen ? (
          <div className="choux-detail" key={chosen.index}>
            <span className="choux-arrow">➜</span>
            <div>
              <strong>Chou {chosen.index + 1} · {chosen.label}</strong>
              <p>{chosen.detail}</p>
            </div>
          </div>
        ) : (
          <div className="choux-detail choux-detail--empty">
            Sélectionnez un choux pour révéler sa crème diplomate.
          </div>
        )}
      </section>
    </div>
  );
}
