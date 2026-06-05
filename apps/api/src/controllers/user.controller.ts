import { Request, Response } from "express";
import { prisma } from "../prisma"; // adjust if your path differs

// GET profile
export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id; // depends on your auth middleware

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
};

// UPDATE profile
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    const { name, bio } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { name, bio },
    });

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: "Update failed" });
  }
};
