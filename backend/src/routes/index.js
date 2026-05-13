import { Router } from "express";
import userRoutes from "./user.routes.js";
import authRoutes from "./auth.routes.js";

const router = Router();

// ✅ NO /api here — server.js already provides it
router.use("/users", userRoutes);
router.use("/auth", authRoutes);

export default router;
