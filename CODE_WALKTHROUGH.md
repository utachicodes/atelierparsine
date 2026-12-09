# Code walkthrough — AtelierParsine

Ce document est fait pour **préparer la soutenance** : pour chaque fichier, il dit ce que fait le code et ce que vous pouvez dire au professeur. Gardez-le ouvert pendant la démo.

---

## 0. Le flux complet en une phrase

> Le navigateur React envoie une requête HTTP à Express ; Express valide, vérifie le JWT, interroge PostgreSQL (Neon) **via Prisma**, puis renvoie du JSON que React affiche.

```
React (Vite, port 5173)
   │  axios + "Authorization: Bearer <JWT>"
   ▼
Express (fonction Vercel) → middleware → route → Prisma → PostgreSQL/Neon
   │  JSON
   ▼
React (states → re-render → animations CSS)
```

---

## 1. Backend — `server/`

### `prisma/schema.prisma`
Le **contrat de la base**. On y déclare 4 modèles et 4 enums.

- `generator client` : Prisma génère un client JavaScript à partir de ce schéma.
- `datasource db` : le pilote est PostgreSQL, l'URL poolée vient de `DATABASE_URL` et l'URL directe (migrations) de `DIRECT_URL`.
- `enum Role { CLIENT ADMIN }` : l'autorisation repose sur cette valeur, stockée en base **et** dans le JWT.
- `enum Category / Format / OrderStatus` : évite les fautes de frappe (« TIRAMISU » ne peut pas devenir « TIRAMISSU »).
- `model User` : `passwordHash` (jamais le mot de passe en clair) + les 2 champs du bonus reset (`resetTokenHash`, `resetTokenExpiresAt`).
- `model Product` : `price` est un entier en FCFA ; `stock = 0` déclenche « Rupture de stock » ; `layers` est du JSON texte pour les animations.
- `model Cart` / `CartItem` : relation **1:1** entre utilisateur et panier (`userId @unique`), et clé composite `@@unique([cartId, productId])` pour ne pas avoir deux lignes du même produit.
- `model Order` / `OrderItem` : `unitPrice` et `productName` sont copiés au moment de la commande : si le prix change ensuite, l'ancienne facture reste vraie.

**Question probable : « Pourquoi un champ `layers` en JSON plutôt qu'une table ? »**
> Parce que la structure des couches est propre à chaque produit et change rarement. Le JSON est lu directement par React pour dessiner l'animation. C'est un compromis simple et lisible pour une démo.

### `src/prisma.js`
```js
export const prisma = new PrismaClient();
```
Une seule instance partagée : Prisma gère le pool de connexions PostgreSQL (URL poolée Neon). Si on en créait une par requête, on épuiserait le pool. En serverless, l'URL poolée est indispensable.

### `src/utils/crypto.js`
Les 4 fonctions de sécurité à connaître :

| Fonction | Explication à dire |
|---|---|
| `hashPassword(plain)` | `bcrypt.hash` avec 12 « rounds » : le hachage est volontairement lent, donc même si la base est volée, on ne retrouve pas les mots de passe. |
| `comparePassword(plain, hash)` | bcrypt recalcule le hash et compare en temps constant. |
| `signToken(user)` | `jwt.sign` avec `{ sub, role, name }` et une expiration de 7 jours. La signature garantit que le client n'a pas modifié le contenu. |
| `hashResetToken(token)` | SHA-256 du jeton de reset. On stocke **le hash**, pas le jeton : la base seule ne suffit pas à réinitialiser un mot de passe. |

`RESET_TOKEN_TTL_MS = 15 minutes` : le lien expire.

**Question probable : « Différence entre authentification et autorisation ? »**
> L'authentification répond à « qui es-tu ? » (JWT valide). L'autorisation répond à « as-tu le droit ? » (`role === 'ADMIN'`). Ce sont deux middlewares différents dans `middleware/auth.js`.

### `src/middleware/auth.js`
- `authenticate` lit `Authorization: Bearer xxx`, retire les 7 premiers caractères, appelle `verifyToken`, puis met `req.user = { id, role, name }` et passe au suivant avec `next()`.
- Si le jeton manque → **401**. S'il est invalide/expiré → **401**.
- `requireAdmin` vérifie `req.user.role` → **403** sinon.
- À expliquer : « 401 = pas connecté, 403 = connecté mais pas autorisé. »

### `src/middleware/validate.js`
Fabrique un middleware à partir d'un schéma **Zod**. Si `safeParse` échoue, on répond 400 avec `flatten().fieldErrors`. Sinon, `req.body` est remplacé par les données propres (les champs non prévus par le schéma sont supprimés).

### `src/middleware/error.js`
- `notFound` : toute route inconnue reçoit un 404 JSON.
- `errorHandler` : dernier middleware, catch toutes les erreurs `next(err)`. Il traduit les codes Prisma `P2002` (doublon email/slug → 409) et `P2025` (introuvable → 404). En production, il cache le message technique.

### `src/routes/auth.js`
Routes publiques sauf `/me`.

1. **register** : on vérifie d'abord l'email (`findUnique`), puis on hash, puis `prisma.user.create` avec `cart: { create: {} }` — le panier est créé en même temps que le compte. On renvoie le JWT.
2. **login** : `findUnique` + `comparePassword`. **Important** : on utilise le même message d'erreur si l'email n'existe pas ou si le mot de passe est faux, pour ne pas révéler quels comptes existent.
3. **me** : route protégée, renvoie `req.user` posé par le middleware. React l'appelle au chargement pour savoir si le jeton stocké est encore bon.
4. **forgot-password (bonus)** : génère 32 octets aléatoires en hexa, stocke le SHA-256 + date d'expiration, construit le lien `${CLIENT_URL}/reset-password?token=...`, l'affiche dans la console et le renvoie dans la réponse (mode démo). Si l'email n'existe pas, on renvoie tout de même un message neutre.
5. **reset-password** : on cherche un utilisateur dont le hash du jeton correspond **et** dont l'expiration est dans le futur (`gt: new Date()`). On met à jour le mot de passe et on efface les champs de reset (le jeton devient inutilisable).

**Question probable : « Pourquoi ne pas stocker le jeton de reset en clair ? »**
> Parce que quiconque lit la base pourrait alors réinitialiser tous les comptes. Le jeton brut circule seulement dans le lien ; la base ne garde que son empreinte.

### `src/routes/products.js`
- `serializeProduct` reparse `product.layers` (JSON texte → objet JS) avant de répondre.
- `GET /` construit un objet `where` en fonction des query params `category`, `format`, `search`. Prisma traduit ça en SQL.
- `GET /:slug` renvoie un produit ou 404.

### `src/routes/cart.js`
- `cartRouter.use(authenticate)` protège **toutes** les routes du fichier en une ligne.
- `getOrCreateCart(userId)` utilise `upsert` : « mets à jour si existe, crée sinon ». C'est une opération idempotente.
- `cartResponse` calcule les `subtotal` et le `total` en JS, et renvoie aussi `{ count }` pour le badge du panier dans la navbar.
- `POST /items` vérifie l'existence du produit, le stock, puis `upsert` avec `quantity: { increment: quantity }` : si le produit est déjà dans le panier, on additionne.
- `PUT /items/:productId` avec `quantity = 0` supprime la ligne.
- `DELETE /items/:productId` supprime la ligne.

### `src/routes/orders.js` — la partie la plus importante à maîtriser
`POST /` utilise `prisma.$transaction(async (tx) => { ... })` :

1. On lit le panier et ses lignes. Panier vide → erreur 400.
2. Pour chaque ligne : on relit le produit, on vérifie `stock >= quantité`.
3. `tx.product.updateMany({ where: { id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } })` : la condition dans le `where** garantit qu'on ne vend pas plus que le stock, même si deux clients achètent en même temps. Si `count === 0`, on annule.
4. On additionne le total et on construit les lignes de commande avec prix et nom figés.
5. `tx.order.create` crée la commande + ses lignes ; `tx.cartItem.deleteMany` vide le panier.
6. Si **n'importe quelle** étape lève une erreur, Prisma annule tout : le stock n'est pas décrémenté à moitié.

`GET /` filtre explicitement sur `userId: req.user.id` : un client ne peut jamais lire la commande d'un autre, même s'il devine un id.

### `src/routes/admin.js`
- `adminRouter.use(authenticate, requireAdmin)` : double barrière serveur.
- `GET /stats` fait 4 requêtes en parallèle avec `Promise.all` (compteurs + somme des totaux).
- `GET /orders` renvoie toutes les commandes avec le client et les lignes.
- `PATCH /orders/:id/status` : Zod limite les statuts à la liste de l'enum.
- `POST /products` et `PATCH /products/:id` : `toData()` sérialise `layers` en JSON avant l'écriture.

### `src/app.js`
Ordre des `app.use` — à expliquer dans cet ordre :
1. `helmet()` : en-têtes HTTP de sécurité.
2. `cors({ origin: CLIENT_URL.split(',') })` : seul le front autorisé peut appeler l'API.
3. `express.json()` : parse le corps des requêtes.
4. `rateLimit` sur `/api/auth` : max 25 requêtes / 15 min (brute force).
5. Montage des 5 routeurs sur leurs préfixes.
6. `notFound` puis `errorHandler` : toujours **à la fin**.

### `src/index.js`
`dotenv/config` charge le `.env`, puis `app.listen(PORT)`. C'est le seul endroit qui ouvre un port.

### `api/index.js` et `vercel.json` (déploiement)
`api/index.js` exporte l'application Express : Vercel l'appelle comme une fonction serverless. `vercel.json` réécrit toutes les URLs vers `/api/index`, donc `/api/products` fonctionne exactement comme en local. En production, c'est cette fonction qui remplace `app.listen` : `src/index.js` sert uniquement au développement.

### `prisma/seed.js`
- Table de 7 produits avec leurs `layers` exacts (Oreo, Spéculoos, Choco Crunch, choux).
- 2 comptes de démo avec des mots de passe connus.
- `upsert` par `slug` / `email` : relancer le seed ne crée pas de doublons.
- Le Choco Crunch 200 ml a `stock: 0` **volontairement** pour montrer « Rupture de stock » en démo.

### `prisma/migrations/.../migration.sql`
Le SQL généré par `prisma migrate diff`. En production, `prisma migrate deploy` l'applique. Ne pas l'éditer à la main : on modifie `schema.prisma` puis on régénère une migration.

---

## 2. Frontend — `client/src/`

### `api.js`
Une seule instance Axios. L'intercepteur `request.use` ajoute le JWT à chaque appel. **À dire :** « Je n'ai pas à répéter le token dans chaque page ; un seul endroit le gère. »

### `context/AuthContext.jsx`
- State `user` + `loading`.
- Au montage : si un jeton existe dans `localStorage`, on appelle `/auth/me`. Succès → `setUser(data.user)` ; échec → on supprime le jeton. `finally` met `loading = false`.
- `login` / `register` : appellent l'API, stockent le jeton, mettent à jour `user`.
- `logout` : supprime le jeton et remet `user` à `null`.
- `useMemo` évite de recréer l'objet de contexte à chaque rendu.

### `context/CartContext.jsx`
Même principe. Le `useEffect` dépend de `[user]` : quand l'utilisateur change, le panier est rechargé (ou vidé si déconnecté). `checkout` appelle `POST /orders` puis vide le panier local.

### `App.jsx`
`BrowserRouter > AuthProvider > CartProvider > Navbar + Routes + Footer`.
Les routes `/commandes` et `/admin` sont enveloppées dans `ProtectedRoute`. `*` redirige vers l'accueil.

### `components/ProtectedRoute.jsx`
3 cas, dans cet ordre : chargement → « Ouverture… » ; pas d'utilisateur → redirection `/login` ; admin requis et rôle incorrect → redirection `/catalogue`. **À dire :** « Le front cache l'accès, mais la vraie sécurité est aussi côté serveur dans `requireAdmin`. »

### `components/ProductArt.jsx`
Les illustrations CSS (en attendant vos photos).
- `PotArt` : `steps.map(...).reverse()` car la première couche de la recette est en **bas** du pot. Chaque `div` est une couche colorée ; `active === index` ajoute la classe `is-active` (zoom + halo).
- `ChouxArt` : `flatMap` transforme « 2 vanille, 2 chocolat, 2 caramel » en 6 choux cliquables. Le 3ᵉ parfum reçoit un petit `chou-heart` pour le cœur au caramel beurre salé.

### `components/TiramisuAnimation.jsx` + `ExplodedTiramisu.jsx` — l'animation à expliquer
Inspirée de la maquette `adjastuff.jpeg` que la propriétaire a montrée : un empilement **éclaté**, chaque couche étant un disque séparé relié à son étiquette par une ligne pointillée.

- States du parent : `active` (couche survolée), `exploded` (pile assemblée ou séparée), `play` (compteur pour rejouer).
- `useEffect` : au montage et à chaque rejeu, on remet `exploded = false`, puis un `setTimeout(250ms)` le repasse à `true`. La transition CSS de `gap` (2px → 16px) fait physiquement « éclater » les couches.
- `ExplodedTiramisu` inverse la liste des couches (`steps.map(...).reverse()`) car la première couche de la recette est en bas du pot.
- Chaque ligne est une grille `[disque] [pointillés] [étiquette]` avec `style={{ '--i': position }}`. Le CSS utilise `transition-delay: calc(var(--i) * 75ms)` : les couches et leurs étiquettes apparaissent en cascade.
- `textureOf(label)` choisit un motif CSS selon le nom : boudoir (points), chantilly (crème), chocolat, croustillant (feuilletine), oreo/spéculoos (éclats).
- `key={play}` sur la `<div class="exploded">` : changer la key démonte/remonte le composant → l'animation repart de zéro. C'est l'astuce React à expliquer.
- `onMouseEnter / onFocus / onClick` mettent `active`, ce qui ajoute `is-active` sur le disque et sur son étiquette (zoom + halo violet).

### `components/ChouxAnimation.jsx`
Même idée : `ChouxArt` à gauche, liste des 3 garnitures à droite, et un panneau `choux-detail` avec une flèche `➜` qui apparaît quand un chou est sélectionné (`key={chosen.index}` relance l'animation).

### `components/ProductCard.jsx`
Une carte = visuel + badge de rupture + infos + prix + 2 boutons. Si `stock === 0`, le bouton est `disabled` et le badge s'affiche. `imageUrl` (photo) sinon illustration CSS.

### `components/ProductModal.jsx`
- `onClick={(e) => e.stopPropagation()}` sur la fenêtre : cliquer dedans ne ferme pas ; cliquer sur le fond (`onClick={onClose}`) ferme.
- `useEffect` bloque le scroll du body et le restaure au démontage.
- Choix de l'animation selon `product.category`.
- `handleAdd` attrape les erreurs (par exemple « ruptured de stock ») et les affiche.

### `pages/Welcome.jsx`
State `step` : 0 = accueil chaleureux, 1 = invitation à créer un compte. C'est la réponse directe à la consigne « accueillir avant de demander la connexion ». Si `user` existe, `<Navigate to="/catalogue" />`.

### `pages/Login.jsx`, `Register.jsx`
Formulaires contrôlés (`value` + `onChange`). `handleSubmit` appelle le contexte, puis `navigate`. Les erreurs API sont affichées via `errorMessage(err)` qui lit `err.response.data.error`.

### `pages/ForgotPassword.jsx` et `ResetPassword.jsx` (bonus)
- Forgot : poste l'email, affiche `data.devResetLink` dans une boîte dédiée.
- Reset : lit `token` dans l'URL avec `useSearchParams`, poste le nouveau mot de passe, puis redirige vers `/login`.
- Les deux mots de passe sont comparés **côté front** pour un retour immédiat ; le serveur revérifie la longueur avec Zod.

### `pages/Catalogue.jsx`
- `useEffect` charge `GET /products`.
- `useMemo` filtre selon `category` et `format` sans refaire le travail à chaque rendu.
- `handleAdd` : si pas de compte → `navigate('/login', { state: { from: '/catalogue' } })` ; sinon `add(productId)`.
- `<ProductModal>` n'est rendu que si `selected` existe.

### `pages/Cart.jsx`
Liste des lignes, boutons + / −, retrait, total. À 0, la ligne est supprimée côté API. Après checkout, on redirige vers `/commandes` avec le numéro de commande dans `location.state`.

### `pages/Orders.jsx`
`GET /orders` au montage, badge de statut coloré (`status-${statut.toLowerCase()}` en CSS).

### `pages/Admin.jsx`
- `Promise.all` charge stats + produits + commandes.
- `saveStock` : `PATCH /admin/products/:id`, puis on remplace la ligne dans le state local (`setProducts(list => list.map(...))`) pour refléter le changement sans recharger la page.
- `toggleRupture` : passe le stock à 0 ou à 10 — parfait pour la démo du badge.
- `setStatus` : `PATCH /admin/orders/:id/status`.
- Formulaire d'ajout : `price` et `stock` sont convertis avec `Number()` car un `<input>` renvoie une chaîne.

### `styles.css`
- Variables CSS en haut : toute la charte violet/blanc est centralisée (`--purple-*`, `--cream`, `--gold`).
- `@keyframes` : `fadeUp`, `fadeIn`, `popIn`, `layerReveal`, `float`, `twinkle`.
- Les media queries à la fin rendent la mise en page responsive.

---

## 3. Réponses rapides aux questions probables

| Question | Réponse courte |
|---|---|
| Pourquoi React ? | Interface découpée en composants réutilisables (ProductCard, animations) et state réactif. |
| Pourquoi Express ? | API REST simple, middleware composables (auth, validation, erreurs). |
| Pourquoi Prisma plutôt que SQL brut ? | Schéma lisible, requêtes typées, migrations, et protection contre l'injection SQL. |
| Pourquoi PostgreSQL/Neon ? | Requêtes relationnelles (panier, commandes, stocks), serverless et scaling à zéro. Le projet a été porté de MySQL à PostgreSQL pour l'hébergement Vercel. |
| Où est le JWT ? | Dans `localStorage` sous `ap_token`, ajouté par l'intercepteur Axios. |
| Comment empêcher un client d'accéder à `/admin` ? | Deux niveaux : `ProtectedRoute admin` côté front et `requireAdmin` côté serveur. |
| Que se passe-t-il si le stock tombe à 0 ? | Le produit affiche « Rupture de stock », le bouton est désactivé, et l'API refuse l'ajout. |
| Comment est calculé le total ? | `price × quantity` par ligne, sommé dans `cartResponse` ; recalculé côté serveur à la commande. |
| Pourquoi un `$transaction` ? | Pour que stock et commande soient cohérents : tout ou rien. |
| Comment marche le bonus reset ? | Jeton aléatoire → hash stocké + expiry 15 min → lien affiché → nouveau mot de passe → jeton effacé. |
| Comment ajouter vos photos ? | Mettre le fichier dans `client/public/images` et renseigner `imageUrl` (admin ou seed). |

---

## 4. Commandes à connaître par cœur

```bash
docker compose up -d postgres       # base locale optionnelle
cd server && npm run prisma:deploy  # créer les tables
cd server && npm run seed           # produits + comptes démo
cd server && npm run dev            # API :5000
cd client && npm run dev            # Front :5173
```

Et la phrase à retenir pour conclure :

> « L'originalité du projet, ce n'est pas seulement le panier : ce sont les animations qui expliquent le produit — les couches du tiramisu et l'intérieur des choux — avec des données décrites une seule fois dans le seed et réutilisées partout. »
