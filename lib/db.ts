import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const shouldLogQueries =
  process.env.NODE_ENV === 'development' && process.env.PRISMA_LOG_QUERIES === 'true';

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: shouldLogQueries ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

export default db;
