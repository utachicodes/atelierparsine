import 'dotenv/config';
import { prisma } from '../src/prisma.js';
import { hashPassword } from '../src/utils/crypto.js';

// Données de la carte AtelierParsine, telles que décrites dans le brief.
// Le champ `layers` est un objet JSON : il alimente directement les animations React.
const products = [
  {
    slug: 'tiramisu-oreo-380',
    name: 'Tiramisu Oreo — 380 ml',
    category: 'TIRAMISU',
    format: 'POT_380ML',
    price: 2000,
    stock: 12,
    description: 'Le grand pot : boudoir, chantilly mascarpone, éclats d’Oreo et un Oreo entier au centre.',
    layers: {
      kind: 'tiramisu',
      intro: 'Dans le pot 380 ml, on retrouve trois boudoirs et, pour finir, un Oreo entier au cœur de la crème.',
      steps: [
        { label: 'Boudoir imbibé de café', detail: '1er boudoir', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Chantilly mascarpone', detail: '', color: '#FFF8E7' },
        { label: 'Brisures d’Oreo', detail: '', color: '#3B3B42' },
        { label: 'Boudoir imbibé de café', detail: '2e boudoir', color: '#C9A46A' },
        { label: 'Crème mascarpone', detail: '', color: '#FFF1DC' },
        { label: 'Brisures d’Oreo sur les rebords', detail: '', color: '#3B3B42' },
        { label: 'Un Oreo entier au centre', detail: 'La signature du 380 ml', color: '#2E2E34' },
      ],
    },
  },
  {
    slug: 'tiramisu-oreo-200',
    name: 'Tiramisu Oreo — 200 ml',
    category: 'TIRAMISU',
    format: 'POT_200ML',
    price: 1200,
    stock: 18,
    description: 'Le petit pot : trois boudoirs, chocolat, crème mascarpone et Oreo sur les côtés.',
    layers: {
      kind: 'tiramisu',
      intro: 'Le pot 200 ml garde les trois boudoirs du grand format, dans une version plus fine.',
      note: '3 boudoirs au total, comme pour le format 380 ml.',
      steps: [
        { label: 'Boudoir imbibé de café', detail: 'Boudoir n°1', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Brisures d’Oreo', detail: '', color: '#3B3B42' },
        { label: 'Couche de crème mascarpone', detail: '', color: '#FFF1DC' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Brisures d’Oreo sur les côtés', detail: '', color: '#3B3B42' },
      ],
    },
  },
  {
    slug: 'tiramisu-speculos-380',
    name: 'Tiramisu Spéculoos — 380 ml',
    category: 'TIRAMISU',
    format: 'POT_380ML',
    price: 2000,
    stock: 10,
    description: 'Comme l’Oreo, mais avec un filet de crème spéculoos Biscoff et des brisures de spéculoos.',
    layers: {
      kind: 'tiramisu',
      intro: 'La version spéculoos remplace les brisures d’Oreo par du biscuit Biscoff et ajoute un filet de crème spéculoos.',
      steps: [
        { label: 'Boudoir imbibé de café', detail: '1er boudoir', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Chantilly mascarpone', detail: '', color: '#FFF8E7' },
        { label: 'Filet de crème spéculoos Biscoff', detail: 'La note gourmande', color: '#C68B45' },
        { label: 'Brisures de spéculoos', detail: '', color: '#8D5A2B' },
        { label: 'Boudoir imbibé de café', detail: '2e boudoir', color: '#C9A46A' },
        { label: 'Crème mascarpone', detail: '', color: '#FFF1DC' },
        { label: 'Brisures de spéculoos sur les rebords', detail: '', color: '#8D5A2B' },
        { label: 'Un spéculoos entier au centre', detail: 'La signature du 380 ml', color: '#7A4A22' },
      ],
    },
  },
  {
    slug: 'tiramisu-speculos-200',
    name: 'Tiramisu Spéculoos — 200 ml',
    category: 'TIRAMISU',
    format: 'POT_200ML',
    price: 1200,
    stock: 14,
    description: 'Petit pot au filet de crème Biscoff, brisures de spéculoos sur les côtés.',
    layers: {
      kind: 'tiramisu',
      intro: 'Même recette que le 380 ml, dans le format 200 ml.',
      note: '3 boudoirs au total, comme pour le format 380 ml.',
      steps: [
        { label: 'Boudoir imbibé de café', detail: 'Boudoir n°1', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Filet de crème spéculoos Biscoff', detail: '', color: '#C68B45' },
        { label: 'Brisures de spéculoos', detail: '', color: '#8D5A2B' },
        { label: 'Couche de crème mascarpone', detail: '', color: '#FFF1DC' },
        { label: 'Brisures de spéculoos sur les côtés', detail: '', color: '#8D5A2B' },
      ],
    },
  },
  {
    slug: 'tiramisu-choco-crunch-380',
    name: 'Tiramisu Choco Crunch — 380 ml',
    category: 'TIRAMISU',
    format: 'POT_380ML',
    price: 2000,
    stock: 9,
    description: 'La version croustillante : une couche de feuilletine au chocolat au lait.',
    layers: {
      kind: 'tiramisu',
      intro: 'Ici, la texture vient de la feuilletine au chocolat au lait, à côté de la crème mascarpone.',
      steps: [
        { label: 'Boudoir imbibé de café', detail: '1er boudoir', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Chantilly mascarpone', detail: '', color: '#FFF8E7' },
        { label: 'Feuilletine au chocolat au lait', detail: 'Le croquant de la maison', color: '#A9743F' },
        { label: 'Boudoir imbibé de café', detail: '2e boudoir', color: '#C9A46A' },
        { label: 'Crème mascarpone', detail: '', color: '#FFF1DC' },
        { label: 'Éclats de chocolat sur les rebords', detail: '', color: '#6B442B' },
        { label: 'Éclat de chocolat au centre', detail: 'La signature du 380 ml', color: '#4E342E' },
      ],
    },
  },
  {
    slug: 'tiramisu-choco-crunch-200',
    name: 'Tiramisu Choco Crunch — 200 ml',
    category: 'TIRAMISU',
    format: 'POT_200ML',
    price: 1200,
    stock: 0, // volontairement à zéro : permet de montrer "Rupture de stock" en démo
    description: 'Petit pot choco crunch avec feuilletine au chocolat au lait. Actuellement en rupture.',
    layers: {
      kind: 'tiramisu',
      intro: 'Le format 200 ml garde la feuilletine au chocolat au lait.',
      note: '3 boudoirs au total, comme pour le format 380 ml.',
      steps: [
        { label: 'Boudoir imbibé de café', detail: 'Boudoir n°1', color: '#C9A46A' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Feuilletine au chocolat au lait', detail: '', color: '#A9743F' },
        { label: 'Couche de crème mascarpone', detail: '', color: '#FFF1DC' },
        { label: 'Filet de chocolat', detail: '', color: '#5D4037' },
        { label: 'Éclats de chocolat sur les côtés', detail: '', color: '#6B442B' },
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
    description: 'Six choux à la crème diplomate : 2 vanille, 2 chocolat et 2 au cœur de caramel beurre salé.',
    layers: {
      kind: 'choux',
      intro: 'Six choux, trois parfums, deux de chaque. Cliquez sur un choux pour voir son intérieur.',
      fillings: [
        { label: 'Crème diplomate à la vanille', count: 2, color: '#F7E7B4', detail: 'Rien d’autre : la vanille pure.' },
        { label: 'Crème diplomate au chocolat', count: 2, color: '#6D4C41', detail: 'Une crème diplomate chocolatée.' },
        { label: 'Crème diplomate au caramel beurre salé', count: 2, color: '#C9895B', detail: 'Avec un cœur au caramel beurre salé.' },
      ],
    },
  },
];

async function main() {
  // Comptes de démonstration (écrasés à chaque seed pour rester prévisibles).
  const adminHash = await hashPassword('Admin123!');
  const clientHash = await hashPassword('Client123!');

  for (const [email, name, role, passwordHash] of [
    ['admin@atelierparisine.fr', 'Administratrice AtelierParsine', 'ADMIN', adminHash],
    ['client@atelierparisine.fr', 'Cliente démo', 'CLIENT', clientHash],
  ]) {
    await prisma.user.upsert({
      where: { email },
      update: { name, role, passwordHash },
      create: { email, name, role, passwordHash, cart: { create: {} } },
    });
  }

  // Upsert = "insère ou mets à jour" : on peut relancer `npm run seed` sans doublons.
  for (const product of products) {
    const data = { ...product, layers: JSON.stringify(product.layers) };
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
