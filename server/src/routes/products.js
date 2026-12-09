import { Router } from 'express';
import { prisma } from '../prisma.js';

export const productsRouter = Router();

// Prisma stocke la description des couches en JSON texte ; on la reparsa pour
// l'envoyer au front sous forme d'objet JavaScript.
export function serializeProduct(product) {
  return {
    ...product,
    layers: product.layers ? JSON.parse(product.layers) : null,
  };
}

// GET /api/products?category=TIRAMISU&format=POT_380ML
productsRouter.get('/', async (req, res, next) => {
  try {
    const { category, format, search } = req.query;
    const where = { archived: false };

    if (category) where.category = category;
    if (format) where.format = format;
    if (search) where.name = { contains: String(search) };

    const products = await prisma.product.findMany({
      where,
      orderBy: { id: 'asc' },
    });

    res.json(products.map(serializeProduct));
  } catch (err) {
    next(err);
  }
});

// GET /api/products/tiramisu-oreo-380
productsRouter.get('/:slug', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { slug: req.params.slug } });
    if (!product || product.archived) return res.status(404).json({ error: 'Produit introuvable.' });
    res.json(serializeProduct(product));
  } catch (err) {
    next(err);
  }
});
