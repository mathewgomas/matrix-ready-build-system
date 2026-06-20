import prisma from "../lib/prisma.js";

// ✅ GET PROFILE (no DB call needed now)
export const getProfile = async (req, res) => {
  try {
    // req.user already comes from auth middleware
    res.json(req.user);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch profile" });
  }
};

// ✅ UPDATE PROFILE (DB needed)
export const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name,
      },
    });

    res.json(updatedUser);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update profile" });
  }
};
