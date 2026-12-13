import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

import { authRouter } from './routes/auth.js';
import { productsRouter } from './routes/products.js';
import { cartRouter } from './routes/cart.js';
import { ordersRouter } from './routes/orders.js';
import { adminRouter } from './routes/admin.js';
import { imagesRouter } from './routes/images.js';
import { notFound, errorHandler } from './middleware/error.js';

export const app = express();

// Sécurité de base : en-têtes HTTP protecteurs + origines autorisées.
app.use(helmet());
const allowedOrigins = [
  'https://atelierparsine-web.vercel.app',
  'http://localhost:5173',
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : []),
];

app.use(cors({
  origin: allowedOrigins,
}));
// Les photos envoyées depuis l'admin dépassent 1 Mo : limite plus large sur cette seule route.
app.use('/api/admin/products/:id/image', express.json({ limit: '6mb' }));
app.use(express.json({ limit: '1mb' }));

// Limite les tentatives de connexion / création de compte (brute force).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});
app.use('/api/auth', authLimiter);

// Les routes sont des "mini-applications" montées sur préfixes.
app.use('/api/auth', authRouter);       // public + /me protégé
app.use('/api/products', productsRouter); // catalogue public
app.use('/api/cart', cartRouter);       // protégé
app.use('/api/orders', ordersRouter);   // protégé
app.use('/api/images', imagesRouter);   // photos des produits, public
app.use('/api/admin', adminRouter);     // protégé + ADMIN

app.use(notFound);
app.use(errorHandler);
