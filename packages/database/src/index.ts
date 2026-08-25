import pg from 'pg';
import { PrismaClient } from './generated/client/index.js';
import type { PrismaClient as PrismaClientType } from './generated/client/index.js';
import { PrismaPg } from '@prisma/adapter-pg';

const { Pool } = (pg as any).default || pg;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientType | undefined;
};

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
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
}

export * from './generated/client/index.js';
