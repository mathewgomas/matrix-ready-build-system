import express from "express";
import prisma from "../lib/prisma.js";
import { getProfile, updateProfile } from "../controllers/user.controller.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// ✅ GET PROFILE
router.get("/profile", protect, getProfile);

// ✅ UPDATE PROFILE
router.put("/profile", protect, async (req, res) => {
  try {
    console.log("USER:", req.user);
    console.log("BODY:", req.body);

    const { name } = req.body;

    const user = await prisma.user.update({
  where: {
    id: req.user.id,
  },
  data: {
    name,
  },
  select: {
    id: true,
    email: true,
    name: true,
    createdAt: true,
    plan: true,
    usage: true,
  },
});

res.json(user);
  } catch (err) {
    console.error("🔥 Profile update error:", err);

    res.status(500).json({
      error: err.message,
    });
  }
});

// ✅ CURRENT USER
router.get("/me", protect, (req, res) => {
  res.json(req.user);
});

export default router;
