import bcrypt from "bcryptjs";
import prisma from "../apps/api/src/lib/prisma.js";

async function main() {
  const hashedPassword = await bcrypt.hash("123456", 10);

  await prisma.user.upsert({
    where: { email: "free@demo.com" },
    update: {
      password: hashedPassword,
      plan: "FREE",
    },
    create: {
      email: "free@demo.com",
      password: hashedPassword,
      name: "Free User",
      plan: "FREE",
    },
  });

  await prisma.user.upsert({
    where: { email: "pro@demo.com" },
    update: {
      password: hashedPassword,
      plan: "PRO",
    },
    create: {
      email: "pro@demo.com",
      password: hashedPassword,
      name: "Pro User",
      plan: "PRO",
    },
  });

  console.log("✅ Seeded users");
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
