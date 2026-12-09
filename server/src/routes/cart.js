import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

export const cartRouter = Router();
cartRouter.use(authenticate); // toutes les routes du panier exigent une session

// Chaque utilisateur a un seul panier : on le crée s'il n'existe pas encore.
export async function getOrCreateCart(userId) {
  return prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

async function cartResponse(userId) {
  const cart = await getOrCreateCart(userId);
  const items = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    include: { product: true },
    orderBy: { id: 'asc' },
  });

  const cleaned = items.map((item) => ({
    id: item.id,
    productId: item.productId,
    name: item.product.name,
    slug: item.product.slug,
    imageUrl: item.product.imageUrl,
    price: item.product.price,
    stock: item.product.stock,
    quantity: item.quantity,
    subtotal: item.product.price * item.quantity,
  }));

  return {
    items: cleaned,
    count: cleaned.reduce((sum, i) => sum + i.quantity, 0),
    total: cleaned.reduce((sum, i) => sum + i.subtotal, 0),
  };
}

cartRouter.get('/', async (req, res, next) => {
  try {
    res.json(await cartResponse(req.user.id));
  } catch (err) {
    next(err);
  }
});

cartRouter.post('/items', validate(z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20).default(1),
})), async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const product = await prisma.product.findUnique({ where: { id: productId } });

    if (!product || product.archived) return res.status(404).json({ error: 'Ce produit n’est plus à la carte.' });
    if (product.stock === 0) return res.status(409).json({ error: 'Rupture de stock.' });
    if (quantity > product.stock) {
      return res.status(409).json({ error: `Stock insuffisant (${product.stock} disponibles).` });
    }

    const cart = await getOrCreateCart(req.user.id);
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity: { increment: quantity } },
      create: { cartId: cart.id, productId, quantity },
    });

    res.status(201).json(await cartResponse(req.user.id));
  } catch (err) {
    next(err);
  }
});

cartRouter.put('/items/:productId', validate(z.object({
  quantity: z.number().int().min(0).max(20),
})), async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const cart = await getOrCreateCart(req.user.id);

    if (req.body.quantity === 0) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
    } else {
      await prisma.cartItem.updateMany({
        where: { cartId: cart.id, productId },
        data: { quantity: req.body.quantity },
      });
    }

    res.json(await cartResponse(req.user.id));
  } catch (err) {
    next(err);
  }
});

cartRouter.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId: Number(req.params.productId) },
    });
    res.json(await cartResponse(req.user.id));
  } catch (err) {
    next(err);
  }
});
