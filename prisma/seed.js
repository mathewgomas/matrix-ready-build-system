import prisma from "../apps/api/src/lib/prisma.js";

async function main() {
  await prisma.user.createMany({
    data: [
      {
        email: "free@demo.com",
        password: "123456", // ✅ REQUIRED
        name: "Free User",  // ✅ REQUIRED
        plan: "FREE",
      },
      {
        email: "pro@demo.com",
        password: "123456", // ✅ REQUIRED
        name: "Pro User",   // ✅ REQUIRED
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
