import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

// Load root .env if present
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const fallbackUrl = 'postgresql://postgres:postgres@localhost:5432/dev_db?schema=public';

export default defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL || fallbackUrl,
  },
  migrations: {
    seed: 'node prisma/seed-metrics.js',
  },
});
