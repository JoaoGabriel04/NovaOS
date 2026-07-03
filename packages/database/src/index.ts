import { PrismaClient } from '@prisma/client';

export * from '@prisma/client';

let prisma: PrismaClient | undefined;

/** Singleton PrismaClient — safe across NestJS hot reloads in dev. */
export function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prisma;
}
