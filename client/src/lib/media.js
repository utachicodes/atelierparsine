// Photos de l'atelier. Tant que `imageUrl` est vide en base, on associe
// les photos aux produits par leur parfum (slug, ou nom pour panier/commandes).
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

export function productPhoto(product) {
  if (!product) return null;
  if (product.imageUrl) return product.imageUrl;
  const key = (product.slug || product.name || product.productName || '')
    .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (key.includes('oreo')) return styled.oreo;
  if (key.includes('speculo')) return styled.speculos;
  return null;
}
