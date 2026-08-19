import { prisma } from '@repo/database';

async function main() {
  const users = await prisma.user.findMany();

  console.log('Database connected ✅');
  console.log(users);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
