import prismaPkg from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const PrismaClient =
  prismaPkg.PrismaClient || prismaPkg.default?.PrismaClient || prismaPkg.default || prismaPkg;

const Pool = pg.Pool || pg.default?.Pool || pg.default || pg;

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
  connectionString,
  ssl:
    connectionString?.includes('render.com') || process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : undefined,
});

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });
export default prisma;
