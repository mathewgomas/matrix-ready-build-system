import bcrypt from "bcryptjs";
import prisma from "../apps/api/src/lib/prisma.js";

async function main() {
  const hashedPassword = await bcrypt.hash("123456", 10);

  await prisma.user.createMany({
    data: [
      {
        email: "free@demo.com",
        password: hashedPassword,
        name: "Free User",
        plan: "FREE",
      },
      {
        email: "pro@demo.com",
        password: hashedPassword,
        name: "Pro User",
        plan: "PRO",
      },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Seeded users");
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
