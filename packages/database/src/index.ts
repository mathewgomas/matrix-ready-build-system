import 'dotenv/config';
import pg from 'pg';
import { PrismaClient } from '@prisma/client';
import type { PrismaClient as PrismaClientType } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const { Pool } = (pg as any).default || pg;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientType | undefined;
  pool: pg.Pool | undefined;
};

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/matrix_zqsq?schema=public';

const pool =
  globalForPrisma.pool ??
  new Pool({
    connectionString,
    ssl:
      connectionString?.includes('render.com') || process.env.NODE_ENV === 'production'
        ? { rejectUnauthorized: false }
        : undefined,
  });

const adapter = new PrismaPg(pool);

export const prisma: PrismaClientType =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
  globalForPrisma.pool = pool;
}

export * from '@prisma/client';
