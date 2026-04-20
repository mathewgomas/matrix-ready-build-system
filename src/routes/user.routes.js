import { Router } from "express";
import { createUser, getUsers } from "../controllers/user.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createUserSchema } from "../validators/user.validator.js";

const router = Router();

router.post("/users", validate(createUserSchema), createUser);
router.get("/users", getUsers);

export default router;