import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import {
  hashPassword,
  comparePassword,
  signToken,
  generateResetToken,
  hashResetToken,
  RESET_TOKEN_TTL_MS,
} from '../utils/crypto.js';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nom trop court.').max(100),
  email: z.string().trim().toLowerCase().email('Email invalide.'),
  password: z.string().min(8, '8 caractères minimum.'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

const resetSchema = z.object({
  token: z.string().length(64, 'Jeton invalide.'),
  password: z.string().min(8, '8 caractères minimum.'),
});

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/register — création de compte (+ création du panier vide).
authRouter.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: 'Cet email est déjà inscrit.' });

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, cart: { create: {} } },
    });

    res.status(201).json({ user: publicUser(user), token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login — vérification du mot de passe puis délivrance du JWT.
authRouter.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    const ok = user && await comparePassword(password, user.passwordHash);

    if (!ok) return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });

    res.json({ user: publicUser(user), token: signToken(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — le front utilise cette route au chargement pour savoir
// si le jeton stocké dans localStorage est encore valide.
authRouter.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/forgot-password — BONUS : lien de réinitialisation "mode démo".
authRouter.post('/forgot-password', validate(forgotSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    // On répond de la même façon même si l'email n'existe pas : on ne révèle
    // pas la liste des comptes inscrits (enumerate attack).
    if (!user) {
      return res.json({ message: 'Si cet email existe, un lien a été généré.' });
    }

    const token = generateResetToken();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetTokenHash: hashResetToken(token),
        resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const devResetLink = `${clientUrl}/reset-password?token=${token}`;

    // Démo : on affiche le lien dans la console du back ET dans la réponse.
    // ⚠️ En production réelle, il faudrait ENVOYER ce lien par email et ne jamais
    // le renvoyer dans la réponse HTTP.
    console.log(`[MOT DE PASSE OUBLIÉ] ${email} -> ${devResetLink}`);
    res.json({ message: 'Lien généré (mode démo).', devResetLink });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password — échange un jeton valide contre un nouveau mot de passe.
authRouter.post('/reset-password', validate(resetSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: hashResetToken(token),
        resetTokenExpiresAt: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Lien invalide ou expiré. Demandez-en un nouveau.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(password),
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    });

    res.json({ message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' });
  } catch (err) {
    next(err);
  }
});
