// Photos de l'atelier. Les produits portent leur photo dans `imageUrl` (modifiable
// depuis l'admin) ; les lignes de commande la retrouvent par le nom du parfum.
//  - styled-* : photos produit mises en scène (table, lin, cuillère) → cartes, fiches
//  - oreo / speculoos : photos prises en main, plus spontanées → accueil
const styled = {
  oreo: '/images/styled-oreo.jpg',
  speculos: '/images/styled-speculoos.jpg',
};

export const heroPhotos = {
  oreo: '/images/oreo.jpg',
  speculos: '/images/speculoos.jpg',
  styledOreo: styled.oreo,
  styledSpeculos: styled.speculos,
};

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// Les photos envoyées depuis l'admin sont servies par l'API (/api/images/…) ;
// les autres liens sont soit complets, soit des fichiers du site (/images/…).
export function resolveImage(url) {
  if (!url) return null;
  return url.startsWith('/api/') ? `${API_ORIGIN}${url}` : url;
}

export function productPhoto(product) {
  if (!product) return null;
  // Produit venant de la base : c'est `imageUrl` qui décide (vide = produit dessiné).
  if ('imageUrl' in product) return resolveImage(product.imageUrl);
  // Lignes de commande (nom seulement) : on retrouve la photo par le parfum.
  const key = (product.slug || product.name || product.productName || '')
    .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (key.includes('oreo')) return styled.oreo;
  if (key.includes('speculo')) return styled.speculos;
  return null;
}
