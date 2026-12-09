import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me-before-deploy';
const SALT_ROUNDS = 12;
export const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes

// bcrypt = fonction de hachage lente : même avec la base volée, on ne lit pas
// les mots de passe en clair.
export function hashPassword(plain) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// Le jeton JWT contient l'identité de l'utilisateur. Il est signé : le client
// ne peut pas le modifier sans invalider la signature.
export function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' },
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// Jeton de réinitialisation : 32 octets aléatoires écrits en hexadécimal (64 caractères).
export function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

// On ne stocke en base que le SHA-256 du jeton : si la base fuit, le jeton brut
// (qui est dans l'e-mail/le lien) reste inutilisable.
export function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
