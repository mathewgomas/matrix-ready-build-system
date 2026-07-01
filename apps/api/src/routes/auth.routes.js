import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
import { logout } from "../controllers/authController.js";

const router = express.Router();

// ✅ REGISTER
router.post("/register", async (req, res) => {
  const { email, password } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    res.json({ message: "User registered successfully", user });
  } catch (err) {
    console.error(err);
    res.status(500).json({
  error: "Registration failed",
  details: err.message
});
  }
});

// ✅ SIGNUP
router.post("/signup", async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // ✅ Check if user exists
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return res.status(400).json({ error: "User already exists" });
    }

    // ✅ Hash password
    const hashed = await bcrypt.hash(password, 10);

    // ✅ Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashed,
        name,
      },
    });

    res.json({
      message: "User created ✅",
      user,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Signup failed" });
  }
});

// ✅ LOGIN
router.post("/login", async (req, res) => {
router.post("/logout", logout);	
  try {
    const { email, password } = req.body;

    // ✅ Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    // ✅ Check password
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.status(400).json({ error: "Invalid password" });
    }

    // ✅ Create JWT token
const token = jwt.sign(
  { userId: user.id },
  process.env.JWT_SECRET || "secret",
  { expiresIn: "7d" }
);

// ✅ Set cookie ✅
res.cookie("token", token, {
  httpOnly: true,
  secure: false, // ✅ set true in production (HTTPS)
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});

// ✅ remove password
const { password: userPassword, ...safeUser } = user;
void userPassword;

// ✅ send ONLY user (no token)
res.json({
  message: "Login successful ✅",
  user: safeUser,
});

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

export default router;

