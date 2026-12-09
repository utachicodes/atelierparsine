# AtelierParsine — boutique de choux & tiramisus

Application web fullstack pour la boulangerie **AtelierParsine** : vitrine chaleureuse, catalogue produit, animations des couches, comptes clients, panier par utilisateur, commandes, espace administrateur, et un parcours « mot de passe oublié » pour la démonstration.

> **Langue :** interface en français · **Prix :** FCFA · **Charte :** violet clair & blanc.

---

## 1. Stack technique

| Couche | Technologie | Rôle |
|---|---|---|
| Front | React 18 + Vite + React Router | Interface, animations CSS, routes protégées |
| Back | Node.js + Express (ES modules) | API REST, authentification, autorisation |
| ORM | **Prisma** | Schéma MySQL, requêtes typées, migrations |
| Base | **MySQL 8** | Utilisateurs, produits, paniers, commandes |
| Sécurité | bcryptjs + JWT + Zod + Helmet + rate-limit | Mots de passe hachés, jetons signés, validation, en-têtes HTTP |
| Déploiement | Vercel (front) + Render (back) + MySQL externe | Production |

---

## 2. Fonctionnalités

- **Accueil chaleureux** : premier écran de bienvenue, puis seulement après l'invitation à créer un compte / se connecter.
- **Inscription & connexion** : mot de passe haché avec bcrypt, JWT signé conservé dans `localStorage`.
- **Autorisation** : deux rôles — `CLIENT` (commande) et `ADMIN` (gère stocks, produits, commandes). Les routes API admin vérifient le rôle côté serveur, pas seulement côté front.
- **Catalogue** : 7 produits, filtres par famille et par format, badge **« Rupture de stock · Out of stock »** dès que `stock = 0`.
- **Animations produit** :
  - *Tiramisu* : vue **éclatée** inspirée de la maquette `adjastuff.jpeg` — les couches sont d'abord assemblées, puis se séparent une par une ; chaque disque est relié par une ligne pointillée à son nom (français + anglais). Boutons « Éclater / Réassembler » et « Rejouer », survol qui met la couche en évidence.
  - *Choux à la crème* : boîte de 6 choux cliquable, coupe transversale avec flèche vers le nom de la garniture (vanille / caramel beurre salé / chocolat).
- **Panier par utilisateur** : ajout, quantités, retrait, total en FCFA.
- **Commande transactionnelle** : le panier devient une commande ; le stock est décrémenté atomiquement ; prix et nom sont « photographiés » dans la commande.
- **Espace admin** : compteurs, modification des stocks, bascule rupture/réappro, ajout de produit, changement de statut des commandes.
- **Bonus « mot de passe oublié »** : lien de réinitialisation valable 15 min, affiché dans l'UI et dans la console du back (mode démo, pas d'e-mail à configurer).

### La carte (données exactes du brief)

| Produit | Format | Prix |
|---|---|---|
| Tiramisu Oreo / Spéculoos / Choco Crunch | 380 ml | 2 000 FCFA |
| Tiramisu Oreo / Spéculoos / Choco Crunch | 200 ml | 1 200 FCFA |
| Boîte de 6 choux à la crème (2 vanille, 2 chocolat, 2 caramel beurre salé) | Boîte | 2 000 FCFA |

Les couches de chaque tiramisu et les garnitures des choux sont décrites dans `server/prisma/seed.js` (champ `layers`) et lues telles quelles par les animations React.

---

## 3. Arborescence

```
AdjaProject/
├── client/                     # React + Vite
│   ├── src/
│   │   ├── api.js              # Axios + intercepteur JWT
│   │   ├── App.jsx             # Routes
│   │   ├── styles.css          # Charte violet/blanc + animations
│   │   ├── context/            # AuthContext, CartContext
│   │   ├── components/         # Navbar, ProductCard, ProductArt, animations, garde de route
│   │   └── pages/              # Welcome, Login, Register, Forgot/Reset, Catalogue, Cart, Orders, Admin
│   ├── vercel.json
│   └── .env.example
├── server/                     # Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma       # Modèles MySQL
│   │   ├── seed.js             # Produits + comptes démo
│   │   └── migrations/         # SQL de création des tables
│   ├── src/
│   │   ├── app.js              # Middlewares + montage des routes
│   │   ├── index.js            # listen()
│   │   ├── prisma.js           # Client Prisma unique
│   │   ├── middleware/         # auth, requireAdmin, validate, errors
│   │   ├── routes/             # auth, products, cart, orders, admin
│   │   └── utils/crypto.js     # bcrypt, JWT, jeton de reset
│   └── .env.example
├── docker-compose.yml          # MySQL 8 local
├── render.yaml                 # Blueprint de déploiement de l'API
└── CODE_WALKTHROUGH.md         # Explication fichier par fichier pour la soutenance
```

---

## 4. Démarrage en local

### 4.1 Pré-requis
Node.js ≥ 20, npm, et **Docker** (ou un MySQL 8 déjà installé).

### 4.2 Base de données

```bash
# À la racine du projet
docker compose up -d mysql
```

Le conteneur crée la base `atelierparisine`, l'utilisateur `atelier` et le mot de passe `atelierparisine` sur le port 3306.

### 4.3 Backend

```bash
cd server
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:deploy     # applique prisma/migrations
npm run seed              #products + 2 comptes de démo
npm run dev               # http://localhost:5000
```

### 4.4 Frontend (dans un autre terminal)

```bash
cd client
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

### 4.5 Comptes de démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Cliente | `client@atelierparisine.fr` | `Client123!` |
| Admin | `admin@atelierparisine.fr` | `Admin123!` |

Ces identifiants sont aussi affichés sur la page de connexion, ce qui facilite la démo.

---

## 5. Parcours de démonstration (15 minutes)

1. **Ouvrir `/`** → écran de bienvenue violet/blanc. Cliquer sur « Entrer dans l'atelier » → invitation à créer un compte / se connecter. *Point à expliquer : on ne demande pas l'inscription avant d'avoir accueilli l'utilisateur.*
2. **Se connecter** avec le compte client.
3. **Catalogue** → filtrer « Tiramisu » puis « Pot 380 ml ».
4. **Ouvrir le Tiramisu Oreo 380 ml** → les couches se séparent automatiquement : 3 boudoirs, filet de chocolat, brisures d'Oreo, chantilly, 3 boudoirs, chantilly, Oreo entier au centre. Cliquer « Réassembler » puis « Éclater », survoler une couche, puis « Rejouer ». *Expliquer le JSON `layers` du seed, l'état `exploded` et l'état `active`.*
5. **Ouvrir le Choco Crunch 200 ml** → badge **Rupture de stock** (stock à 0 dans le seed). *Montrer le passage `admin` pour le réapprovisionner.*
6. **Boîte de 6 choux** → cliquer sur les choux : les flèches révèlent les 3 garnitures, 2 de chaque.
7. **Ajouter au panier** → `/panier` → modifier les quantités → « Passer commande ». *Expliquer la transaction Prisma et la décrémentation du stock.*
8. **Mes commandes** → la commande apparaît avec son statut.
9. **Se déconnecter, se reconnecter en admin** → `/admin` → changer le stock, repasser un produit en rupture, changer le statut d'une commande.
10. **Bonus** : `/forgot-password` → saisir `client@atelierparisine.fr` → le lien s'affiche → l'ouvrir → nouveau mot de passe → reconnexion. *Expliquer le hash SHA-256 du jeton et l'expiration à 15 min.*

---

## 6. API REST

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Créer un compte + panier vide |
| POST | `/api/auth/login` | public | Vérifier mot de passe, renvoyer le JWT |
| GET | `/api/auth/me` | connecté | Vérifier le jeton au chargement du front |
| POST | `/api/auth/forgot-password` | public | Générer un lien de reset (démo) |
| POST | `/api/auth/reset-password` | public | Remplacer le mot de passe |
| GET | `/api/products` | public | Catalogue, filtres `category`, `format`, `search` |
| GET | `/api/products/:slug` | public | Un produit |
| GET | `/api/cart` | connecté | Panier de l'utilisateur |
| POST | `/api/cart/items` | connecté | Ajouter une quantité |
| PUT | `/api/cart/items/:productId` | connecté | Fixer la quantité (0 = retirer) |
| DELETE | `/api/cart/items/:productId` | connecté | Retirer du panier |
| POST | `/api/orders` | connecté | Checkout transactionnel |
| GET | `/api/orders` | connecté | Ses commandes |
| GET | `/api/admin/stats` | **admin** | Compteurs du tableau de bord |
| GET | `/api/admin/orders` | **admin** | Toutes les commandes |
| PATCH | `/api/admin/orders/:id/status` | **admin** | Changer le statut |
| POST | `/api/admin/products` | **admin** | Ajouter un produit |
| PATCH | `/api/admin/products/:id` | **admin** | Modifier stock / prix / infos |

---

## 7. Déploiement

### 7.1 Base de données MySQL

Render ne fournit pas de MySQL managé. Utiliser un hébergeur MySQL externe (PlanetScale, Aiven, Railway, ou tout serveur MySQL accessible), puis récupérer une URL du type :

```
mysql://USER:PASSWORD@HOST:3306/DATABASE
```

### 7.2 Backend sur Render

1. Créer un compte Render → **New → Blueprint** → sélectionner ce dépôt.
2. `render.yaml` est détecté automatiquement : service `atelierparisine-api`, `rootDir: server`.
3. Renseigner la variable `DATABASE_URL` (et vérifier `CLIENT_URL`). `JWT_SECRET` est généré automatiquement par Render.
4. Au démarrage : `prisma migrate deploy` crée les tables, puis `npm start` lance l'API.
5. Récupérer l'URL publique, par exemple `https://atelierparisine-api.onrender.com`.

### 7.3 Frontend sur Vercel

1. **Add New → Project** → importer le dépôt → **Root Directory : `client`**.
2. Framework : Vite. Build Command `npm run build`, Output Directory `dist` (détectés automatiquement).
3. Ajouter la variable d'environnement `VITE_API_URL` = URL du backend Render (sans `/api`).
4. `client/vercel.json` réécrit toutes les routes vers `index.html` (nécessaire pour React Router).
5. Déployer, puis mettre l'URL Vercel dans `CLIENT_URL` côté Render et redéployer l'API.

> Si vous préférez tout mettre sur Render, le `render.yaml` contient un service `static` commenté pour le front.

### 7.4 GitHub

Le dossier peut être poussé tel quel (les dossiers `node_modules`, `dist` et les `.env` sont ignorés) :

```bash
git init
git add .
git commit -m "AtelierParsine - fullstack React/Node/Prisma/MySQL"
gh repo create atelierparisine --public --source=. --remote=origin --push
```

Si `gh` n'est pas installé : créer le dépôt sur github.com puis `git remote add origin <URL>` et `git push -u origin main`.

---

## 8. Ajouter les photos plus tard

Tant que `imageUrl` est `null`, l'application dessine le produit en CSS (`ProductArt.jsx`). Pour utiliser vos photos :

1. Déposer les images dans `client/public/images/` (ex. `oreo-380.jpg`).
2. Dans l'admin, ou dans `server/prisma/seed.js`, renseigner `imageUrl: "/images/oreo-380.jpg"`.
3. Relancer `npm run seed` si vous avez modifié le seed.

Le champ `layers` reste indépendant des photos : les animations continuent à fonctionner.

---

## 9. Sécurité & limites à connaître pour la soutenance

- **JWT dans `localStorage`** : simple et lisible pour une démo. En production stricte, on préférera un cookie `httpOnly` + `SameSite` + CSRF.
- **Bonus reset** : le lien est renvoyé dans la réponse HTTP et affiché dans l'UI **uniquement pour la démonstration**. En production, il doit être envoyé par e-mail (Nodemailer/Resend) et jamais exposé. Le jeton brut n'est jamais stocké en base : seul son SHA-256 l'est.
- **Validation Zod** sur toutes les entrées : empêche les champs imprévus et les types invalides.
- **Transactions** : empêchent de décrémenter le stock si la commande échoue.
- **Rate limit** sur `/api/auth` : ralentit les tentatives de force brute.
- Pas de paiement en ligne : la commande est enregistrée avec un statut « En attente ».

---

## 10. Pour aller plus loin

Lisez [`CODE_WALKTHROUGH.md`](./CODE_WALKTHROUGH.md) : explication fichier par fichier, avec les réponses aux questions probables du professeur.
