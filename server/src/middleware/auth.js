import { verifyToken } from '../utils/crypto.js';

// Authentification : "qui es-tu ?" — on lit le jeton Bearer envoyé par React.
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Connectez-vous pour accéder à cette ressource.' });
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role, name: payload.name };
    next();
  } catch {
    return res.status(401).json({ error: 'Session expirée ou jeton invalide.' });
  }
}

// Autorisation : "as-tu le droit ?" — certaines routes sont réservées aux ADMIN.
export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Accès réservé à l’administration.' });
  }
  next();
}
