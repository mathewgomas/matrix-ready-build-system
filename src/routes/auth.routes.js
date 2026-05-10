import { verifyOrigin } from "../middleware/verifyOrigin.js";
import { Router } from "express";
import {
  login,
  callback,
  logout,
} from "../controllers/auth.controller.js";

const router = Router();

/**
 * Start Microsoft Entra login
 * GET /auth/login
 */
router.get("/login", login);

/**
 * Entra redirect callback
 * GET /auth/callback
 */
router.get("/callback", callback);

/**
 * Logout
 * POST /auth/logout
 */
router.post("/logout", verifyOrigin, logout);

export default router;

