import { useId, useMemo } from 'react';
import { motion } from 'motion/react';
import { rng } from '../../lib/random.js';
import { spring } from '../../lib/motion.js';

// 2 choux par parfum = 6 choux. On garde l'indice de parfum pour la coupe.
export function expandChoux(fillings = []) {
  return fillings.flatMap((filling, fillingIndex) =>
    Array.from({ length: filling.count || 0 }, () => ({ ...filling, fillingIndex })),
  ).map((chou, index) => ({ ...chou, index }));
}

export const hasHeart = (filling) => /caramel/i.test(filling?.label || '');

// --------------------------------------------------------------------------
// Vue de dessus d'un chou : dôme doré, craquelin et sucre glace.
// --------------------------------------------------------------------------
export function ChouTop({ seed = 1, size = 100 }) {
  const uid = useId().replace(/:/g, '');
  const cracks = useMemo(() => {
    const r = rng(seed * 7919);
    // Craquelin : un réseau de petites plaques irrégulières sur le dôme.
    const plates = [];
    for (let k = 0; k < 26; k += 1) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 30;
      const s = 6 + r() * 7;
      const pts = Array.from({ length: 6 }, (_, j) => {
        const t = (j / 6) * Math.PI * 2 + r() * 0.5;
        return `${(Math.cos(t) * s).toFixed(1)},${(Math.sin(t) * s).toFixed(1)}`;
      }).join(' ');
      plates.push({ x: 50 + Math.cos(a) * d, y: 48 + Math.sin(a) * d, pts, v: r() });
    }
    const sugar = Array.from({ length: 36 }, () => ({ x: 26 + r() * 48, y: 24 + r() * 40, s: 0.5 + r() * 1.1 }));
    return { plates, sugar };
  }, [seed]);

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`dome-${uid}`} cx=".38" cy=".32" r=".75">
          <stop offset="0" stopColor="#F3CD8A" />
          <stop offset=".45" stopColor="#D69A52" />
          <stop offset=".85" stopColor="#A2612A" />
          <stop offset="1" stopColor="#7A441B" />
        </radialGradient>
        <clipPath id={`clip-${uid}`}><circle cx="50" cy="48" r="38" /></clipPath>
      </defs>
      <circle cx="50" cy="48" r="38" fill={`url(#dome-${uid})`} />
      <g clipPath={`url(#clip-${uid})`}>
        {cracks.plates.map((p, k) => (
          <polygon
            key={k}
            points={p.pts}
            transform={`translate(${p.x} ${p.y})`}
            fill={p.v > 0.5 ? '#E8B670' : '#C98843'}
            fillOpacity=".45"
            stroke="#6E3A14"
            strokeOpacity=".45"
            strokeWidth=".9"
          />
        ))}
        <circle cx="50" cy="48" r="38" fill={`url(#dome-${uid})`} opacity=".35" />
      </g>
      {cracks.sugar.map((s, k) => (
        <circle key={k} cx={s.x} cy={s.y} r={s.s} fill="#FFFDF8" opacity=".85" />
      ))}
      <ellipse cx="38" cy="32" rx="12" ry="7" fill="#fff" opacity=".18" transform="rotate(-30 38 32)" />
    </svg>
  );
}

// --------------------------------------------------------------------------
// La boîte de 6, vue de dessus. Le chou choisi se soulève (ressort).
// --------------------------------------------------------------------------
export function ChouxBox({ fillings = [], selected = -1, onSelect, interactive = true }) {
  const choux = expandChoux(fillings);
  const display = choux.length ? choux : Array.from({ length: 6 }, (_, index) => ({ index }));

  return (
    <div className="choux-box">
      <div className="choux-box-inner">
        {display.map((chou) => {
          const isActive = selected === chou.index;
          return (
            <motion.button
              type="button"
              key={chou.index}
              className={`chou-cell ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelect?.(chou.index)}
              disabled={!interactive}
              aria-label={`Chou ${chou.index + 1}${chou.label ? ` · ${chou.label}` : ''}`}
              aria-pressed={isActive}
              whileHover={interactive ? { y: -4, scale: 1.03 } : undefined}
              whileTap={interactive ? { scale: 0.96 } : undefined}
              animate={isActive ? { y: -10, scale: 1.08 } : { y: 0, scale: 1 }}
              transition={spring.ui}
            >
              <span className="chou-cell-shadow" />
              <ChouTop seed={chou.index + 3} />
            </motion.button>
          );
        })}
      </div>
      <div className="choux-box-label">
        <span className="mono-mark" aria-hidden="true" />
        Atelier Parsine · 6 choux
      </div>
    </div>
  );
}

// --------------------------------------------------------------------------
// Coupe d'un chou : le chapeau se soulève et pivote, la crème apparaît.
// --------------------------------------------------------------------------
export function ChouCut({ filling, open = true }) {
  const uid = useId().replace(/:/g, '');
  const color = filling?.color || '#F7E7B4';
  const heart = hasHeart(filling);
  const plates = useMemo(() => {
    const r = rng(4242);
    // Craquelin : plaques arrondies et irrégulières, plus serrées au sommet.
    return Array.from({ length: 46 }, () => {
      const x = 62 + r() * 176;
      const top = 150 - Math.sqrt(Math.max(0, 1 - ((x - 150) / 102) ** 2)) * 74;
      return { x, y: top + 6 + r() * (150 - top - 14), rx: 6 + r() * 9, ry: 4 + r() * 5, a: (r() - 0.5) * 50, v: r() };
    });
  }, []);

  return (
    <svg viewBox="0 0 300 260" className="chou-cut" role="img" aria-label={filling?.label || 'Chou'}>
      <defs>
        <linearGradient id={`shell-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E9B46A" />
          <stop offset=".6" stopColor="#C27F3C" />
          <stop offset="1" stopColor="#8A4D1E" />
        </linearGradient>
        <linearGradient id={`side-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".3" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".12" />
          <stop offset=".75" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".32" />
        </linearGradient>
        <radialGradient id={`cream-${uid}`} cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </radialGradient>
        <radialGradient id={`floor-${uid}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#2a1215" stopOpacity=".3" />
          <stop offset="1" stopColor="#2a1215" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`lid-${uid}`}>
          <path d="M 48 150 C 48 52, 252 52, 252 150 Z" />
        </clipPath>
      </defs>

      <ellipse cx="150" cy="222" rx="120" ry="16" fill={`url(#floor-${uid})`} />

      {/* Base du chou */}
      <path d="M 48 150 C 44 206, 256 206, 252 150 Z" fill={`url(#shell-${uid})`} />
      <path d="M 48 150 C 44 206, 256 206, 252 150 Z" fill={`url(#side-${uid})`} />
      {/* Tranche : pâte à choux alvéolée autour de la crème */}
      <ellipse cx="150" cy="150" rx="102" ry="20" fill="#F0D19B" />
      <ellipse cx="150" cy="150" rx="102" ry="20" fill="none" stroke="#B77834" strokeWidth="3" />

      {/* Crème pochée : rosace en dôme */}
      <motion.g
        initial={{ y: 14, scale: 0.92, opacity: 0.6 }}
        animate={{ y: open ? 0 : 14, scale: open ? 1 : 0.92, opacity: open ? 1 : 0.6 }}
        transition={{ ...spring.layer, delay: open ? 0.12 : 0 }}
        style={{ originX: 0.5, originY: 1 }}
      >
        <path
          d="M 60 152 C 62 120, 92 102, 118 112 C 128 92, 172 92, 182 112 C 208 102, 238 120, 240 152 C 200 166, 100 166, 60 152 Z"
          fill={color}
        />
        <path d="M 78 140 C 98 124, 124 126, 138 136" stroke="#fff" strokeOpacity=".55" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M 162 128 C 184 118, 210 124, 222 140" stroke="#fff" strokeOpacity=".4" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path
          d="M 60 152 C 62 120, 92 102, 118 112 C 128 92, 172 92, 182 112 C 208 102, 238 120, 240 152 C 200 166, 100 166, 60 152 Z"
          fill={`url(#cream-${uid})`}
        />
        {heart && (
          <g>
            {/* Cœur coulant : caramel brillant qui affleure et déborde un peu */}
            <path d="M 126 124 C 128 110, 172 110, 174 124 C 170 132, 162 128, 158 136 C 154 130, 144 134, 138 130 C 132 132, 126 130, 126 124 Z" fill="#9C4A17" />
            <path d="M 131 121 C 134 112, 166 112, 169 121 C 160 125, 140 125, 131 121 Z" fill="#C46E2A" />
            <path d="M 138 116 C 146 113, 156 113, 160 116" stroke="#fff" strokeOpacity=".6" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        )}
      </motion.g>

      {/* Chapeau : se soulève et pivote comme si on l'ouvrait à la main */}
      <motion.g
        initial={{ y: 0, x: 0, rotate: 0 }}
        animate={open ? { y: -78, x: 18, rotate: 14 } : { y: 0, x: 0, rotate: 0 }}
        transition={spring.layer}
        style={{ originX: 1, originY: 1 }}
      >
        <path d="M 48 150 C 48 52, 252 52, 252 150 Z" fill={`url(#shell-${uid})`} />
        <g clipPath={`url(#lid-${uid})`}>
          {plates.map((p, k) => (
            <ellipse
              key={k} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry}
              transform={`rotate(${p.a} ${p.x} ${p.y})`}
              fill={p.v > 0.5 ? '#F0C27D' : '#C98A45'} fillOpacity=".55"
              stroke="#6E3A14" strokeOpacity=".28" strokeWidth=".8"
            />
          ))}
        </g>
        <path d="M 48 150 C 48 52, 252 52, 252 150 Z" fill={`url(#side-${uid})`} />
        <ellipse cx="112" cy="88" rx="30" ry="12" fill="#fff" opacity=".2" transform="rotate(-22 112 88)" />
        <ellipse cx="150" cy="150" rx="102" ry="7" fill="#E3B97C" />
      </motion.g>
    </svg>
  );
}
