
import { Router } from "express";
import prisma from "../db/prisma.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireRole } from "../middleware/requireRole.js";
import { verifyOrigin } from "../middleware/verifyOrigin.js";

const router = Router();

/**
 * GET /api/me
 * Logged-in user's profile
 */
router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.session.user.id },
  });

  res.json(user);
});
/**
 * PUT /api/me
 * Update logged-in user's profile
 */
router.put(
  "/me",
  requireAuth,      // ✅ must be logged in
  verifyOrigin,     // ✅ CSRF protection
  async (req, res) => {
    const { name } = req.body;

    // Basic validation (example)
    if (typeof name !== "string" || name.length === 0) {
      return res.status(400).json({ error: "Invalid name" });
    }

    const user = await prisma.user.update({
      where: { id: req.session.user.id },
      data: { name },
    });

    res.json(user);
  }
);

/**
 * GET /api/admin/health
 * Admin-only endpoint
 */
router.get(
  "/admin/health",
  requireRole("ADMIN"),
  (req, res) => {
    res.json({ status: "admin-ok" });
  }
);

export default router;
