import { Router } from "express";
import { getProfile, updateProfile } from "../controllers/user.controller";

const router = Router();

// GET /user/profile
router.get("/profile", getProfile);

// PUT /user/profile
router.put("/profile", updateProfile);

export default router;

