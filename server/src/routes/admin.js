import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { serializeProduct } from './products.js';

export const adminRouter = Router();

// Double barrière : il faut être connecté ET être ADMIN.
adminRouter.use(authenticate, requireAdmin);

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, 'slug: lettres minuscules et tirets uniquement.'),
  category: z.enum(['TIRAMISU', 'CHOUX']),
  format: z.enum(['POT_200ML', 'POT_380ML', 'BOX_6']),
  price: z.number().int().positive(),
  description: z.string().min(5),
  imageUrl: z.string().url().nullable().optional(),
  stock: z.number().int().min(0),
  layers: z.any().optional(), // objet JSON décrivant les couches pour l'animation
});

function toData(body) {
  const data = { ...body };
  // On ne touche aux couches que si le client les envoie vraiment : une simple
  // modification de stock ne doit pas effacer les données des animations.
  if (Object.prototype.hasOwnProperty.call(body, 'layers')) {
    data.layers = body.layers ? JSON.stringify(body.layers) : null;
  }
  return data;
}

// GET /api/admin/stats — petits compteurs affichés sur le tableau de bord.
adminRouter.get('/stats', async (req, res, next) => {
  try {
    const [users, products, orders, revenue] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { total: true } }),
    ]);
    res.json({ users, products, orders, revenue: revenue._sum.total || 0 });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/orders — toutes les commandes, tous clients confondus.
adminRouter.get('/orders', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: { items: true, user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/orders/:id/status', validate(z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'READY', 'DELIVERED', 'CANCELLED']),
})), async (req, res, next) => {
  try {
    const order = await prisma.order.update({
      where: { id: Number(req.params.id) },
      data: { status: req.body.status },
    });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/products', validate(productSchema), async (req, res, next) => {
  try {
    const product = await prisma.product.create({ data: toData(req.body) });
    res.status(201).json(serializeProduct(product));
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/products/:id', validate(productSchema.partial()), async (req, res, next) => {
  try {
    const product = await prisma.product.update({
      where: { id: Number(req.params.id) },
      data: toData(req.body),
    });
    res.json(serializeProduct(product));
  } catch (err) {
    next(err);
  }
});
