import prismaPkg from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const PrismaClient = prismaPkg.PrismaClient || prismaPkg.default?.PrismaClient || prismaPkg.default;
const Pool = pg.Pool || pg.default?.Pool || pg.default;

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });
export default prisma;
