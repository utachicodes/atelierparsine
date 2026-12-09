# AtelierParsine · boutique de choux et tiramisus

Application web fullstack pour la boulangerie **AtelierParsine** : vitrine chaleureuse, catalogue, animation « éclatée » des couches, comptes clients, panier par utilisateur, commandes, espace administrateur, et parcours « mot de passe oublié » pour la démonstration.

**🌐 Application en ligne : https://atelierparsine.utachi.website**  
**📦 Dépôt GitHub : https://github.com/utachicodes/atelierparsine**

> **Langue :** interface en français (détails des couches aussi en anglais) · **Prix :** FCFA · **Charte :** violet clair & blanc.

---

## 1. Stack technique

| Couche | Technologie | Rôle |
|---|---|---|
| Front | React 18 + Vite + React Router | Interface, animations CSS, routes protégées |
| API | Node.js + Express en fonction Vercel | Routes REST, auth, autorisation |
| ORM | **Prisma** | Schéma, requêtes typées, migrations |
| Base | **PostgreSQL sur Neon** | Utilisateurs, produits, paniers, commandes |
| Sécurité | bcryptjs + JWT + Zod + Helmet + rate-limit | Mots de passe hachés, jetons signés, validation |
| Hébergement | **Vercel** (front + API) · **Neon** (base) | Production |

> Le projet a démarré avec MySQL comme demandé au départ, puis a été porté à **PostgreSQL** pour être hébergé sur Neon et déployé entièrement sur Vercel, comme demandé ensuite. Les requêtes applicatives sont identiques : seul le `provider` Prisma et le SQL généré changent.

---

## 2. Fonctionnalités

- **Accueil** : écran d'ouverture, hero avec les photos de l'atelier, section où le défilement remplit un tiramisu couche par couche puis sépare les couches.
- **Inscription & connexion** : mot de passe haché avec bcrypt, JWT signé conservé dans `localStorage`. Les deux comptes de démonstration sont affichés sur la page de connexion (un clic pour entrer).
- **Autorisation** : rôles `CLIENT` et `ADMIN`, contrôlés côté serveur (`requireAdmin`) **et** côté front (`ProtectedRoute`).
- **Catalogue** : 7 produits, filtres famille/format, badge **« Rupture de stock · Out of stock »** dès que `stock = 0`.
- **Animation des tiramisus** : la barquette transparente dessinée en SVG ; chaque ingrédient y est versé (poche à douille, filet, pluie d'éclats, boudoirs) et la couche monte. Les couches se séparent ensuite, chacune reliée à son étiquette (français + anglais).
- **Atelier de montage** (`/atelier`) : on choisit parfum et format, puis on verse chaque couche dans l'ordre de la recette ; jauge en ml, récapitulatif et ajout au panier.
- **Animation des choux** : boîte de 6 cliquable, coupe transversale et flèche vers la garniture (vanille / caramel beurre salé / chocolat), 2 de chaque.
- **Panier par utilisateur** : ajout, quantités, retrait, total FCFA.
- **Commande transactionnelle** : stock décrémenté atomiquement, prix et nom figés dans la commande.
- **Espace admin** : compteurs, statuts de commandes, et gestion complète de la carte : ajouter, modifier (nom, description, catégorie, format, prix, stock), changer ou retirer la photo (glisser-déposer, réduite dans le navigateur puis stockée en base), supprimer. Un produit déjà commandé n'est pas effacé mais archivé (retiré de la carte, gardé dans l'historique) et peut être remis en vente.
- **Bonus** : lien de reset valable 15 min, affiché dans l'UI et la console (mode démo).

### La carte (spécifications exactes)

**380 ml : 2 000 FCFA**
- **Oreo** : 3 boudoirs (1re couche) · filet de chocolat · brisures d'Oreo · chantilly mascarpone · 3 boudoirs (2e couche) · chantilly mascarpone · brisures d'Oreo sur les bords & Oreo entier au centre.
- **Spéculoos** : même montage avec filet de crème Lotus Biscoff et spéculoos (brisures + biscuit entier au centre).
- **Choco Crunch** : 3 boudoirs · feuilletine + chocolat au lait · chantilly mascarpone · 3 boudoirs · chantilly mascarpone · filet de chocolat.

**200 ml : 1 200 FCFA**
- **Oreo** : boudoir (base) · chocolat · brisures d'Oreo · chantilly mascarpone · chocolat & Oreo sur les bords.
- **Spéculoos** : boudoir · crème Biscoff · brisures de spéculoos · chantilly · Biscoff & spéculoos sur les bords.
- **Choco Crunch** : boudoir · feuilletine + lait · couche croustillante · chantilly · chocolat & crunch sur les bords.

**Boîte de 6 choux : 2 000 FCFA** : 2 vanille (crème diplomate seule), 2 caramel beurre salé (crème diplomate + cœur au caramel), 2 chocolat (crème diplomate chocolat).

---

## 3. Arborescence

```
AdjaProject/
├── client/                     # React + Vite (projet Vercel "atelierparsine")
│   ├── src/
│   │   ├── api.js, App.jsx, styles.css
│   │   ├── context/            # AuthContext, CartContext
│   │   ├── lib/                # motion, lenis, random, media
│   │   ├── components/         # Navbar, Footer, ProductCard, ProductModal,
│   │   │   │                   # ProductVisual, AuthLayout, ProtectedRoute
│   │   │   ├── tiramisu/       # Tub (barquette, versement), layerKinds
│   │   │   ├── choux/          # ChouxBox, ChouCut
│   │   │   └── fx/             # SplitText, Reveal, Preloader, Cursor…
│   │   └── pages/              # Welcome, Login, Register, Forgot/Reset,
│   │                           # Catalogue, Atelier, Cart, Orders, Admin
│   ├── vercel.json
│   └── .env.example
├── server/                     # Express (projet Vercel "atelierparsine-api")
│   ├── api/index.js            # Fonction serverless = app Express
│   ├── vercel.json
│   ├── prisma/
│   │   ├── schema.prisma       # Modèles PostgreSQL
│   │   ├── seed.js             # Produits + comptes démo
│   │   └── migrations/         # SQL PostgreSQL
│   ├── src/                    # app, index, prisma, middleware, routes, utils
│   └── .env.example
├── docker-compose.yml          # PostgreSQL local (optionnel)
├── README.md
└── CODE_WALKTHROUGH.md
```

---

## 4. Données de production

- **Base Neon** : projet `atelierparisine`, base `neondb`, région `aws-us-west-2`.
- **API** : https://atelierparsine-api.vercel.app
- **Front** : https://atelierparsine.utachi.website
- **Comptes de démonstration** (affichés sur la page de connexion) :

| Rôle | Email | Mot de passe |
|---|---|---|
| Cliente | `client@atelierparsine.fr` | `Client123!` |
| Admin | `admin@atelierparsine.fr` | `Admin123!` |

---

## 5. Démonstration (15 minutes)

1. **https://atelierparsine.utachi.website** → accueil chaleureux → « Entrer dans l'atelier » → créer un compte / se connecter.
2. Connexion avec le compte client.
3. Catalogue → filtrer « Tiramisu » puis « Pot 380 ml ».
4. Ouvrir le Tiramisu Oreo 380 ml → les couches se séparent : 3 boudoirs, chocolat, Oreo, chantilly, 3 boudoirs, chantilly, Oreo entier. Cliquer « Réassembler », « Éclater », survoler une couche, « Rejouer ».
5. Ouvrir le Choco Crunch 200 ml → badge **Rupture de stock** (stock 0). Le réapprovisionner depuis l'admin pour montrer la bascule.
6. Boîte de choux → cliquer sur les 6 choux pour voir les 3 garnitures.
7. Ajouter au panier → `/panier` → quantités → « Passer commande » → transaction Prisma + stock décrémenté.
8. « Mes commandes » → statut de la commande.
9. Se connecter en admin → `/admin` → stocks, rupture, statuts.
10. **Bonus** : `/forgot-password` → `client@atelierparsine.fr` → lien affiché → nouveau mot de passe → reconnexion.

---

## 6. API REST

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Créer un compte + panier |
| POST | `/api/auth/login` | public | JWT |
| GET | `/api/auth/me` | connecté | Vérifier le jeton |
| POST | `/api/auth/forgot-password` | public | Lien de reset (démo) |
| POST | `/api/auth/reset-password` | public | Nouveau mot de passe |
| GET | `/api/products` | public | Catalogue + filtres |
| GET | `/api/products/:slug` | public | Un produit |
| GET | `/api/cart` | connecté | Panier |
| POST | `/api/cart/items` | connecté | Ajouter |
| PUT | `/api/cart/items/:productId` | connecté | Quantité (0 = retirer) |
| DELETE | `/api/cart/items/:productId` | connecté | Retirer |
| POST | `/api/orders` | connecté | Checkout transactionnel |
| GET | `/api/orders` | connecté | Ses commandes |
| GET | `/api/admin/stats` | **admin** | Compteurs |
| GET | `/api/admin/orders` | **admin** | Toutes les commandes |
| PATCH | `/api/admin/orders/:id/status` | **admin** | Statut |
| POST | `/api/admin/products` | **admin** | Ajouter un produit |
| PATCH | `/api/admin/products/:id` | **admin** | Stock / prix / infos |

---

## 7. Déploiement (ce qui a été fait)

1. **Neon** : création du projet PostgreSQL `atelierparisine`, puis `npx prisma migrate deploy` et `npm run seed`.
2. **API Vercel** : projet `atelierparsine-api`, `rootDir: server`. `server/api/index.js` exporte l'app Express ; `server/vercel.json` réécrit toutes les routes vers cette fonction. Variables : `DATABASE_URL` (poolée), `DIRECT_URL`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`.
3. **Front Vercel** : projet `atelierparsine`, `rootDir: client`, variable `VITE_API_URL=https://atelierparsine-api.vercel.app`. `client/vercel.json` réécrit les routes SPA vers `index.html`.
4. **Domaine** : `atelierparsine.utachi.website` sur le projet front (certificat émis, DNS Vercel). L’ancienne adresse `atelierparisine.utachi.website` redirige (308) vers la nouvelle.

Les deux projets Vercel sont reliés au dépôt GitHub (`rootDirectory` : `client` et `server`) : **chaque push sur `main` redéploie le front et l'API**. Les autres branches donnent des déploiements de prévisualisation.

Redéploiement manuel, depuis la racine du dépôt si besoin :

```bash
vercel deploy --prod --yes --project atelierparsine-api
vercel deploy --prod --yes --project atelierparsine
```

---

## 8. Local

```bash
docker compose up -d postgres        # optionnel : base locale
cd server
cp .env.example .env                 # URL Neon ou localhost
npm install && npm run prisma:generate && npm run prisma:deploy && npm run seed
npm run dev
# autre terminal
cd client && cp .env.example .env && npm install && npm run dev
```

`.env` contient `VITE_API_URL=http://localhost:5000` côté client pour le dev.

---

## 9. Ajouter les photos plus tard

Depuis l'admin : **Modifier** → **Choisir une photo** (ou glisser l'image). La photo est réduite à 1600 px, stockée en base (`ProductImage`) et servie par `GET /api/images/:id`. **Retirer la photo** : le produit est de nouveau dessiné en SVG (`ProductVisual.jsx`).

---

## 10. Sécurité & points à expliquer

- **JWT dans `localStorage`** : simple et lisible pour une démo ; en production stricte, cookie `httpOnly` + CSRF.
- **Bonus reset** : le lien est affiché volontairement pour la démonstration. En production réelle, il doit partir par e-mail. Le jeton brut n'est jamais stocké : seule son empreinte SHA-256 est en base.
- **Validation Zod**, **rate limit** sur `/api/auth`, **bcrypt**, **Helmet**, **CORS** sur le domaine autorisé.
- **Transactions Prisma** : stock et commande cohérents (tout ou rien).
- Pas de paiement en ligne : la commande reste au statut « En attente ».

---

## 11. Pour aller plus loin

[`CODE_WALKTHROUGH.md`](./CODE_WALKTHROUGH.md) : explication fichier par fichier et réponses aux questions probables du professeur.
