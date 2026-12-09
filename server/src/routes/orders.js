import { Router } from 'express';
import { prisma } from '../prisma.js';
import { authenticate } from '../middleware/auth.js';

export const ordersRouter = Router();
ordersRouter.use(authenticate);

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

// POST /api/orders — transformation du panier en commande.
// $transaction : tout réussit ou rien n'est modifié (pas de stock décrémenté
// si la commande échoue à mi-chemin).
ordersRouter.post('/', async (req, res, next) => {
  try {
    const userId = req.user.id;

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: true },
      });
      if (!cart || cart.items.length === 0) fail(400, 'Votre panier est vide.');

      let total = 0;
      const lines = [];

      for (const item of cart.items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product || product.archived || product.stock < item.quantity) {
          fail(409, `Rupture de stock : ${product?.name || 'un produit'} n’est plus disponible.`);
        }

        // updateMany avec condition `stock >= quantité` = protection contre
        // deux clients qui achètent le dernier pot en même temps.
        const updated = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) fail(409, 'Le stock a changé, veuillez réessayer.');

        // On "photographie" le prix et le nom : la facture ne change pas si le
        // admin modifie le produit plus tard.
        total += product.price * item.quantity;
        lines.push({
          productId: product.id,
          productName: product.name,
          unitPrice: product.price,
          quantity: item.quantity,
        });
      }

      const created = await tx.order.create({
        data: { userId, total, items: { create: lines } },
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    });

    const full = await prisma.order.findUnique({
      where: { id: order.id },
      include: { items: true },
    });
    res.status(201).json(full);
  } catch (err) {
    next(err);
  }
});

// GET /api/orders — uniquement les commandes de l'utilisateur connecté.
ordersRouter.get('/', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: Number(req.params.id), userId: req.user.id },
      include: { items: true },
    });
    if (!order) return res.status(404).json({ error: 'Commande introuvable.' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});
