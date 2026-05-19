import "dotenv/config";
import pkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const { PrismaClient } = pkg;
const { Pool } = pg;

// ✅ create DB pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// ✅ create adapter
const adapter = new PrismaPg(pool);

// ✅ pass adapter to Prisma
const prisma = new PrismaClient({
  adapter,
});

export default prisma;
