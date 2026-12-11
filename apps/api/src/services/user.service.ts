import { prisma } from '@repo/database';

const safeUserServiceSelect = {
  id: true,
  email: true,
  name: true,
  plan: true,
  usage: true,
  createdAt: true,
} as const;

export async function getAllUsers() {
  return prisma.user.findMany({
    select: safeUserServiceSelect,
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: safeUserServiceSelect,
  });
}

export async function createUser(email: string, password: string, name?: string) {
  return prisma.user.create({
    data: {
      email,
      password,
      name,
    },
    select: safeUserServiceSelect,
  });
}
