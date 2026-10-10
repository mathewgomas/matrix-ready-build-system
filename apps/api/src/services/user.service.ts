import { prisma } from '@repo/database';

export async function getAllUsers() {
  return prisma.user.findMany();
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function createUser(email: string, password: string, name?: string) {
  return prisma.user.create({
    data: {
      email,
      password,
      name,
    },
  });
}
