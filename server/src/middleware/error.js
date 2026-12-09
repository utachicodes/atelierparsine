export function notFound(req, res) {
  res.status(404).json({ error: `Route inconnue : ${req.method} ${req.path}` });
}

// Dernier middleware : il reçoit toutes les erreurs passées à next(err).
export function errorHandler(err, req, res, next) {
  console.error('[ERREUR]', err);

  // Violation de contrainte unique Prisma (email ou slug déjà pris).
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Cette valeur existe déjà (email ou produit).' });
  }
  // Enregistrement introuvable (update/delete sur un id inexistant).
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Ressource introuvable.' });
  }

  const message = process.env.NODE_ENV === 'production'
    ? 'Erreur interne du serveur.'
    : err.message;

  res.status(err.status || 500).json({ error: message });
}
