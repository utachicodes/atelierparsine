import { Router } from 'express';
import { prisma } from '../prisma.js';

export const imagesRouter = Router();

// GET /api/images/12?v=… — photo envoyée depuis l'admin.
// L'URL change à chaque nouvel envoi (?v=), on peut donc la garder en cache longtemps.
imagesRouter.get('/:productId', async (req, res, next) => {
  try {
    const image = await prisma.productImage.findUnique({ where: { productId: Number(req.params.productId) } });
    if (!image) return res.status(404).json({ error: 'Image introuvable.' });
    res.set({
      'Content-Type': image.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      // Le front est sur un autre domaine : il doit pouvoir afficher l'image.
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.send(Buffer.from(image.data));
  } catch (err) {
    next(err);
  }
});
