import { Router } from "express";
import userRoutes from "./user.routes.js";

const router = Router();

router.use("/api", userRoutes);

export default router;
