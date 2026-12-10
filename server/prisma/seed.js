import 'dotenv/config';
import { prisma } from '../src/prisma.js';
import { hashPassword } from '../src/utils/crypto.js';

// Données exactes de la carte AtelierParsine fournies par la propriétaire.
// `label` = français (interface), `detail` = anglais (version présentée au professeur).
// Le champ `layers` est un objet JSON : il alimente directement les animations React.
const products = [
  {
    slug: 'tiramisu-oreo-380',
    name: 'Tiramisu Oreo, 380 ml',
    category: 'TIRAMISU',
    format: 'POT_380ML',
    price: 2000,
    stock: 12,
    description: '3 boudoirs, filet de chocolat, éclats d’Oreo, chantilly mascarpone, 3 boudoirs, chantilly, Oreo entier au centre.',
    layers: {
      kind: 'tiramisu',
      intro: 'Le format 380 ml : deux étages de 3 boudoirs et un Oreo entier au centre.',
      steps: [
        { label: '3 boudoirs, 1re couche', detail: '3 Boudoir Biscuits (first layer)', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: 'Chocolate Drizzle', color: '#5D4037' },
        { label: 'Brisures d’Oreo', detail: 'Crushed Oreo', color: '#3B3B42' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
        { label: '3 boudoirs, 2e couche', detail: '3 Boudoir Biscuits (second layer)', color: '#C9A46A' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone (again)', color: '#FFF8E7' },
        { label: 'Brisures d’Oreo sur les bords & Oreo entier au centre', detail: 'Crushed Oreo on the edge & whole Oreo in the center', color: '#2E2E34' },
      ],
    },
  },
  {
    slug: 'tiramisu-speculos-380',
    name: 'Tiramisu Spéculoos, 380 ml',
    category: 'TIRAMISU',
    format: 'POT_380ML',
    price: 2000,
    stock: 10,
    description: 'Même structure que l’Oreo, avec un filet de crème Biscoff et des spéculoos.',
    layers: {
      kind: 'tiramisu',
      intro: 'Même montage que l’Oreo, avec la crème Lotus Biscoff à la place du chocolat.',
      steps: [
        { label: '3 boudoirs, 1re couche', detail: '3 Boudoir Biscuits (first layer)', color: '#C9A46A' },
        { label: 'Filet de crème Biscoff Lotus', detail: 'Biscoff Lotus Cream Drizzle', color: '#C68B45' },
        { label: 'Brisures de spéculoos', detail: 'Crushed Speculoos Biscuit', color: '#8D5A2B' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
        { label: '3 boudoirs, 2e couche', detail: '3 Boudoir Biscuits (second layer)', color: '#C9A46A' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone (again)', color: '#FFF8E7' },
        { label: 'Brisures de spéculoos sur les bords & spéculoos entier au centre', detail: 'Crushed Speculoos on the edge & whole Speculoos Biscuit in the center', color: '#7A4A22' },
      ],
    },
  },
  {
    slug: 'tiramisu-choco-crunch-380',
    name: 'Tiramisu Choco Crunch, 380 ml',
    category: 'TIRAMISU',
    format: 'POT_380ML',
    price: 2000,
    stock: 9,
    description: 'Feuilletine au chocolat au lait, chantilly mascarpone et deux étages de boudoirs.',
    layers: {
      kind: 'tiramisu',
      intro: 'La version croustillante : feuilletine + chocolat au lait entre les boudoirs.',
      steps: [
        { label: '3 boudoirs, 1re couche', detail: '3 Boudoir Biscuits (first layer)', color: '#C9A46A' },
        { label: 'Feuilletine & chocolat au lait', detail: 'Feuilletine + Milk Chocolate Mix', color: '#A9743F' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
        { label: '3 boudoirs, 2e couche', detail: '3 Boudoir Biscuits (second layer)', color: '#C9A46A' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone (again)', color: '#FFF8E7' },
        { label: 'Filet de chocolat', detail: 'Chocolate Drizzle', color: '#5D4037' },
      ],
    },
  },
  {
    slug: 'tiramisu-oreo-200',
    name: 'Tiramisu Oreo, 200 ml',
    category: 'TIRAMISU',
    format: 'POT_200ML',
    price: 1200,
    stock: 18,
    description: 'Base de boudoir, chocolat, Oreo, chantilly mascarpone et Oreo sur les bords.',
    layers: {
      kind: 'tiramisu',
      intro: 'Le format 200 ml : une base de boudoir et une seule couche de chantilly.',
      note: '200 ml : Boudoir Biscuits (base layer).',
      steps: [
        { label: 'Boudoirs, couche de base', detail: 'Boudoir Biscuits (base layer)', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: 'Chocolate Drizzle', color: '#5D4037' },
        { label: 'Brisures d’Oreo', detail: 'Crushed Oreo', color: '#3B3B42' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
        { label: 'Filet de chocolat & brisures d’Oreo sur les bords', detail: 'Chocolate Drizzle & Crushed Oreo on the Edges', color: '#2E2E34' },
      ],
    },
  },
  {
    slug: 'tiramisu-speculos-200',
    name: 'Tiramisu Spéculoos, 200 ml',
    category: 'TIRAMISU',
    format: 'POT_200ML',
    price: 1200,
    stock: 14,
    description: 'Base de boudoir, crème Biscoff, spéculoos, chantilly et spéculoos sur les bords.',
    layers: {
      kind: 'tiramisu',
      intro: 'Le 200 ml spéculoos reprend la structure du 380 ml avec une seule base de boudoir.',
      note: '200 ml : Boudoir Biscuits (base layer).',
      steps: [
        { label: 'Boudoirs, couche de base', detail: 'Boudoir Biscuits (base layer)', color: '#C9A46A' },
        { label: 'Filet de crème Biscoff Lotus', detail: 'Biscoff Lotus Cream Drizzle', color: '#C68B45' },
        { label: 'Brisures de spéculoos', detail: 'Crushed Speculoos Biscuit', color: '#8D5A2B' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
        { label: 'Crème Biscoff & brisures de spéculoos sur les bords', detail: 'Biscoff Lotus Cream Drizzle & Crushed Speculoos on the Edges', color: '#7A4A22' },
      ],
    },
  },
  {
    slug: 'tiramisu-choco-crunch-200',
    name: 'Tiramisu Choco Crunch, 200 ml',
    category: 'TIRAMISU',
    format: 'POT_200ML',
    price: 1200,
    stock: 0, // volontairement à zéro : permet de montrer "Rupture de stock" en démo
    description: 'Boudoir, feuilletine au lait, couche croustillante, chantilly et chocolat sur les bords.',
    layers: {
      kind: 'tiramisu',
      intro: 'Le 200 ml choco crunch garde la feuilletine et ajoute une couche croustillante.',
      note: '200 ml : Boudoir Biscuits (base layer).',
      steps: [
        { label: 'Boudoirs, couche de base', detail: 'Boudoir Biscuits (base layer)', color: '#C9A46A' },
        { label: 'Feuilletine & chocolat au lait', detail: 'Feuilletine + Milk Chocolate', color: '#A9743F' },
        { label: 'Couche croustillante', detail: 'Crushed Crunch Layer', color: '#8B5E34' },
        { label: 'Chantilly mascarpone', detail: 'Chantilly Mascarpone', color: '#FFF8E7' },
        { label: 'Filet de chocolat & croustillant sur les bords', detail: 'Chocolate Drizzle & Crunch on the Edges', color: '#5D4037' },
      ],
    },
  },
  {
    slug: 'choux-a-la-creme-boite-6',
    name: 'Boîte de 6 choux à la crème',
    category: 'CHOUX',
    format: 'BOX_6',
    price: 2000,
    stock: 15,
    description: '6 choux : 2 vanille, 2 caramel beurre salé avec cœur, 2 chocolat.',
    layers: {
      kind: 'choux',
      intro: '6 pièces : 2 vanille, 2 caramel beurre salé, 2 chocolat. Cliquez sur un choux pour voir son intérieur.',
      fillings: [
        {
          label: 'Crème diplomate vanille', count: 2, color: '#F7E7B4',
          detail: 'Choux Shell + Crème Diplomate (only the cream). 2 pièces.',
        },
        {
          label: 'Crème diplomate au caramel beurre salé', count: 2, color: '#C9895B',
          detail: 'Choux Shell + Crème Diplomate + Cœur au caramel beurre salé (inside center). 2 pièces.',
        },
        {
          label: 'Crème diplomate chocolat', count: 2, color: '#6D4C41',
          detail: 'Choux Shell + Crème Diplomate Chocolat. 2 pièces.',
        },
      ],
    },
  },
];

async function main() {
  // Comptes de démonstration (écrasés à chaque seed pour rester prévisibles).
  const adminHash = await hashPassword('Admin123!');
  const clientHash = await hashPassword('Client123!');

  for (const [email, name, role, passwordHash] of [
    ['admin@atelierparsine.fr', 'Administratrice AtelierParsine', 'ADMIN', adminHash],
    ['client@atelierparsine.fr', 'Cliente démo', 'CLIENT', clientHash],
  ]) {
    await prisma.user.upsert({
      where: { email },
      update: { name, role, passwordHash },
      create: { email, name, role, passwordHash, cart: { create: {} } },
    });
  }

  // Upsert = "insère ou mets à jour" : on peut relancer `npm run seed` sans doublons.
  // Photos de l'atelier fournies avec le site (modifiables ensuite depuis l'admin).
  const photoFor = (slug) => {
    // 380 ml : photos mises en scène ; 200 ml : barquettes prises en main.
    const small = slug.endsWith('-200');
    if (slug.includes('oreo')) return small ? '/images/oreo.jpg' : '/images/styled-oreo.jpg';
    if (slug.includes('speculos')) return small ? '/images/speculoos.jpg' : '/images/styled-speculoos.jpg';
    if (slug.startsWith('choux')) return '/images/choux.jpg';
    return null;
  };

  for (const product of products) {
    const data = { imageUrl: photoFor(product.slug), ...product, layers: JSON.stringify(product.layers) };
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: data,
      create: data,
    });
  }

  console.log(`✅ Seed terminé : ${products.length} produits et 2 comptes de démonstration.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
