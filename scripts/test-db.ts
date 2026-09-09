import 'dotenv/config';
import { prisma } from '@repo/database';

async function main() {
  console.log('DATABASE_URL =', process.env.DATABASE_URL ? 'FOUND' : 'MISSING');

  const result = await prisma.$queryRawUnsafe('SELECT 1 AS ok');

  console.log('✅ Database connection successful');
  console.log(result);
}

main()
  .catch((error) => {
    console.error('❌ Database connection failed');
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
