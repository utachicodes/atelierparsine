import { PrismaClient } from '@prisma/client';

// Une seule instance de Prisma pour toute l'application : elle gère le pool
// de connexions à PostgreSQL (Neon). On la partage avec tous les modules.
export const prisma = new PrismaClient();
