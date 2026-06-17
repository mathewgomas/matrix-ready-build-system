import { Router } from "express";
import { getProfile, updateProfile } from "../controllers/user.controller.ts";
import { requireAuth } from "../lib/auth.js";
import prisma from "../lib/prisma.js";

const router = Router();

// GET /user/profile
router.get("/profile", getProfile);

// PUT /user/profile
router.put("/profile", updateProfile);

// ✅ NEW: GET /user/me
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
  where: { id: req.user.id },
  select: {
    id: true,
    email: true,
    name: true,
    plan: true,
    usage: true,
  },
});

    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

export default router;

