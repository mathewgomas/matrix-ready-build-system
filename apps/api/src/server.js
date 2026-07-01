import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve("../../.env") });

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import bcrypt from "bcryptjs";      
import jwt from "jsonwebtoken";      

import prisma from "./lib/prisma.js";
import { logRequest } from "./lib/logRequest.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import metricsRouter from "./routes/metrics.js";
import paymentRouter from "./routes/payment.js";
import userRouter from "./routes/user.routes.js";
import authRouter from "./routes/auth.routes.js";

const app = express();

console.log("✅ DATABASE_URL:", process.env.DATABASE_URL);

// ✅ FIXED CORS (IMPORTANT 🔥)
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// ✅ ROUTES
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/metrics", metricsRouter);
app.use("/api/dashboard", dashboardRouter);

// ✅ HEALTH
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

/**
 * ✅ DB INIT WITH RETRY
 */
async function init() {
  try {
    console.log("Connecting to DB...");
    await prisma.$connect();
    console.log("✅ DB connected");
  } catch (err) {
    console.error("❌ DB connection failed:", err);
    process.exit(1);
  }
}

/**
 * ✅ REGISTER
 */
app.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    res.json({ message: "User registered ✅" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * ✅ LOGIN
 */
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("LOGIN ATTEMPT:", { email, password });

    const user = await prisma.user.findUnique({
      where: { email },
    });

    console.log("USER FROM DB:", user); // ✅ add this

    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    const isValid = await bcrypt.compare(password, user.password);
    console.log("PASSWORD MATCH:", isValid); // ✅ add this

    if (!isValid) {
      return res.status(400).json({ error: "Invalid password" });
    }

    console.log("JWT_SECRET:", process.env.JWT_SECRET); // ✅ add this

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    console.log("TOKEN CREATED ✅"); // ✅ add this

    res.json({ token });

  } catch (err) {
    console.error("LOGIN ERROR:", err); // ✅ VERY IMPORTANT
    res.status(500).json({ error: err.message });
  }
});

/**
 * ✅ AUTH MIDDLEWARE
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  // ✅ Step 1: Check header exists
  if (!authHeader) {
    return res.status(401).json({ error: "No token" });
  }

  // ✅ Step 2: Check correct format
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Invalid format (use Bearer token)" });
  }

  // ✅ Step 3: Extract token
  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Token missing" });
  }

  try {
    // ✅ Step 4: Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ Step 5: Attach user
    req.user = decoded;

    next();

  } catch (err) {
    console.error(err);
    return res.status(403).json({ error: "Invalid or expired token" });
  }
}

/**
 * ✅ PROFILE
 */
app.get("/profile", authMiddleware, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
  });

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
  });
});
app.get("/api/user/me", async (req, res) => {
  try {
    // ✅ TEMP: just return the first user
    const user = await prisma.user.findFirst();

    if (!user) {
      return res.status(404).json({
        error: "No user found",
      });
    }

    res.json(user);

  } catch (err) {
    console.error("User fetch error:", err);

    res.status(500).json({
      error: "Failed to fetch user",
    });
  }
});
/**
 * ✅ TEST LOG
 */
app.get("/api/test-log", async (req, res) => {
  const start = Date.now();

  await new Promise(r => setTimeout(r, 120));

  await logRequest({
    model: "demo-model",
    method: "GET",
    path: "/api/test-log",
    status: 200,
    latencyMs: Date.now() - start,
    inputTok: 50,
    outputTok: 80,
  });

  res.json({ message: "Logged ✅" });
});

app.use("/api/metrics", metricsRouter);

app.get("/", (req, res) => {
  res.send("🚀 API is running");
});

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    console.log("🚀 Starting server...");

    await init();

    app.listen(PORT, () => {
      console.log(`✅ API running on port ${PORT}`);
    });

  } catch (err) {
    console.error("❌ Failed to start server", err);
    process.exit(1);
  }
}

// ✅ GOOGLE USER SYNC
app.post("/users/sync", async (req, res) => {
  try {
    const { email, name } = req.body;

    // ✅ 1. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    // ✅ 2. If exists → return it
    if (existingUser) {
      return res.json(existingUser);
    }

    // ✅ 3. Create new user
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password: "google-auth", // placeholder (not used)
      },
    });

    res.json(newUser);

  } catch (err) {
    console.error("User sync error:", err);

    res.status(500).json({
      error: "User sync failed",
    });
  }
});
startServer();

