import { PrismaClient } from '@prisma/client';

// Une seule instance de Prisma pour toute l'application : elle gère le pool
// de connexions à MySQL. On la partage avec tous les modules qui en ont besoin.
export const prisma = new PrismaClient();
