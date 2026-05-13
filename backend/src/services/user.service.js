import prisma from "../db/prisma.js";

export const createUser = async ({ email, name }) => {
  return prisma.user.create({
    data: { email, name },
  });
};

export const getUsers = async () => {
  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
  });
};