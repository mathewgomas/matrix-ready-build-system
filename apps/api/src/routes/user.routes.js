import express from "express";
import { getProfile, updateProfile } from "../controllers/user.controller.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// ✅ GET PROFILE (protected)
router.get("/profile", protect, getProfile);

// ✅ UPDATE PROFILE (protected)
router.put("/profile", protect, updateProfile);

// ✅ CURRENT USER (VERY IMPORTANT)
router.get("/me", protect, (req, res) => {
  res.json(req.user); // ✅ Already attached in middleware
});

export default router;
