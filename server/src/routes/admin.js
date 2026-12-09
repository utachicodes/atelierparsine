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
  // Lien complet (https://…) ou chemin sur le site (/images/…). null = pas de photo, on dessine le produit.
  imageUrl: z.string().trim().max(500)
    .refine((v) => /^https?:\/\//.test(v) || v.startsWith('/'), 'Lien d’image invalide.')
    .nullable().optional(),
  archived: z.boolean().optional(),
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
      prisma.product.count({ where: { archived: false } }),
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

// GET /api/admin/products — toute la carte, produits archivés compris.
adminRouter.get('/products', async (req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: [{ archived: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { orderItems: true } } },
    });
    res.json(products.map(({ _count, ...p }) => ({ ...serializeProduct(p), orderCount: _count.orderItems })));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/products/:id
// Jamais commandé : supprimé pour de bon. Déjà commandé : archivé (retiré de la carte,
// stock à 0) pour que les commandes passées gardent leur produit.
adminRouter.delete('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const ordered = await prisma.orderItem.count({ where: { productId: id } });
    if (ordered > 0) {
      const product = await prisma.product.update({ where: { id }, data: { archived: true, stock: 0 } });
      await prisma.cartItem.deleteMany({ where: { productId: id } });
      return res.json({ archived: true, product: serializeProduct(product) });
    }
    await prisma.product.delete({ where: { id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const imageSchema = z.object({
  dataUrl: z.string().regex(/^data:image\/(jpeg|png|webp);base64,/, 'Format accepté : JPEG, PNG ou WebP.'),
});

// PUT /api/admin/products/:id/image — { dataUrl: "data:image/jpeg;base64,…" }
adminRouter.put('/products/:id/image', validate(imageSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [, mime, base64] = req.body.dataUrl.match(/^data:(image\/[a-z]+);base64,(.*)$/s);
    const data = Buffer.from(base64, 'base64');
    if (data.length > MAX_IMAGE_BYTES) return res.status(413).json({ error: 'Image trop lourde (4 Mo maximum).' });

    await prisma.productImage.upsert({
      where: { productId: id },
      update: { mime, data },
      create: { productId: id, mime, data },
    });
    // ?v= change à chaque envoi : les navigateurs ne gardent pas l'ancienne photo.
    const product = await prisma.product.update({
      where: { id },
      data: { imageUrl: `/api/images/${id}?v=${Date.now()}` },
    });
    res.json(serializeProduct(product));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/products/:id/image — retire la photo : le produit est de nouveau dessiné.
adminRouter.delete('/products/:id/image', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await prisma.productImage.deleteMany({ where: { productId: id } });
    const product = await prisma.product.update({ where: { id }, data: { imageUrl: null } });
    res.json(serializeProduct(product));
  } catch (err) {
    next(err);
  }
});
