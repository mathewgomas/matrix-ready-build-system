import express from "express";
import prisma from "../lib/prisma.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const userId = req.cookies.token;

    console.log("🍪 Cookies received:", req.cookies);

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    return res.json({
      user,
      stats: {
        revenue: 1000,
        users: 50,
        orders: 25,
      },
      chart: [],
    });

  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
