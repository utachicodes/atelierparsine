// Photos de l'atelier. Les produits portent leur photo dans `imageUrl` (modifiable
// depuis l'admin) ; les lignes de commande la retrouvent par le nom du parfum.
//  - styled-* : barquettes 380 ml mises en scène (table, lin, cuillère)
//  - oreo / speculoos : barquettes 200 ml, prises en main
//  - choux : la boîte de 6 choux, ouverte
const styled = {
  oreo: '/images/styled-oreo.jpg',
  speculos: '/images/styled-speculoos.jpg',
};

export const heroPhotos = {
  oreo: '/images/oreo.jpg',
  speculos: '/images/speculoos.jpg',
  styledOreo: styled.oreo,
  styledSpeculos: styled.speculos,
  choux: '/images/choux.jpg',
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
  const small = key.includes('200');
  if (key.includes('oreo')) return small ? heroPhotos.oreo : styled.oreo;
  if (key.includes('speculo')) return small ? heroPhotos.speculos : styled.speculos;
  if (key.includes('choux')) return heroPhotos.choux;
  return null;
}
