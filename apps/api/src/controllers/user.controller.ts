import prisma from "../lib/prisma.js";

// ✅ GET profile
export const getProfile = async (req, res) => {
  try {
    // ✅ TEMP: simulate logged-in user
    const user = await prisma.user.findUnique({
      where: { email: "free@demo.com" },
    });

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
};

// ✅ UPDATE profile
export const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;

    const updatedUser = await prisma.user.update({
      where: { email: "free@demo.com" },
      data: { name },
    });

    res.json(updatedUser);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Update failed" });
  }
};

