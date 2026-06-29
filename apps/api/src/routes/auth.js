import express from "express";
import prisma from "../lib/prisma.js";

const router = express.Router();

// ✅ LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    // ✅ find or create user
    let user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          plan: "FREE",
        },
      });
    }

    // ✅ set cookie
    res.cookie("token", user.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    });

    return res.json({
      message: "Logged in",
      user,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

// ✅ ME (get current user)
router.get("/me", async (req, res) => {
  try {
    const userId = req.cookies.token;

    if (!userId) {
      return res.status(401).json({ error: "No token" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid user" });
    }

    res.json(user);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

export default router;
