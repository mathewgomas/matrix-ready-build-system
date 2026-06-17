import "dotenv/config";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cors from "cors";

import prisma from "./lib/prisma.js";
import metricsRouter from "./routes/metrics.js";
import paymentRouter from "./routes/payment.js";
import userRouter from "./routes/user.routes.ts"; // ✅ ADD THIS
import { logRequest } from "./lib/logRequest.js";
import authRouter from "./routes/auth.routes.js";
const app = express();

// ✅ CORS
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.options("*", cors());

app.use(express.json());

// ✅ REGISTER ROUTES
app.use("/api/payment", paymentRouter);
app.use("/api/metrics", metricsRouter); // (add if not already)
app.use("/api/user", userRouter);       // ✅ NEW
app.use("/api/auth", authRouter);

// ✅ HEALTH
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

/**
 * ✅ DB INIT WITH RETRY
 */
async function init() {
  for (let i = 0; i < 5; i++) {
    try {
      console.log("Connecting to DB... attempt", i + 1);
      await prisma.$connect();
      console.log("✅ DB connected");
      return;
    } catch (err) {
      console.log("Retrying DB...");
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  throw new Error("DB failed after retries");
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

    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return res.status(400).json({ error: "Invalid password" });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ token });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * ✅ AUTH MIDDLEWARE
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: "No token" });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;
    next();

  } catch {
    res.status(403).json({ error: "Invalid token" });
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

    app.listen(PORT, "0.0.0.0", () => {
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

