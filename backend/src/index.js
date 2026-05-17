import { exchangeCodeForToken, parseIdToken } from "./auth/oidc.js";
import { getClient } from "./auth/oidc.js";
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";

import pkg from "@prisma/client";
import dns from "dns";

// ✅ Force IPv4 globally
dns.setDefaultResultOrder("ipv4first");
const { PrismaClient } = pkg;

const app = express();

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

const PORT = 3000;

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not set");
}

app.use(express.json());
app.use(cors({ origin: "http://localhost:5173" }));

// ✅ Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// ✅ Start login (OIDC v6)
app.get("/auth/login", async (req, res) => {
  try {
    
app.get("/auth/login", (req, res) => {
  const url = getAuthUrl();
  res.redirect(url);
});


    const url = client.authorizationUrl({
      scope: "openid profile email",
    });

    res.redirect(url);

  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to start login");
  }
});
app.get("/auth/callback", async (req, res) => {
  try {
      update: {
        email: claims.preferred_username,
        name: claims.name,
      },
      create: {
        externalId: claims.oid,
        tenantId: claims.tid,
        email: claims.preferred_username,
        name: claims.name,
      },
    });

    const appToken = jwt.sign(
      {
        sub: user.id,
        role: user.role,
        tenantId: user.tenantId,
      },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.redirect(`http://localhost:5173/dashboard?token=${appToken}`);

  } catch (err) {
    console.error(err);
    res.status(500).send("Authentication failed");
  }
});

// ✅ Handle Microsoft redirect
app.get("/auth/callback", async (req, res) => {
  try {
    const { code } = req.query;

    // ✅ 1. Check code
    if (!code) {
      return res.status(400).send("Missing authorization code");
    }

    // ✅ 2. Exchange code → tokens
    const tokenResponse = await exchangeCodeForToken(code);

    // ✅ 3. Extract identity from ID token
    const claims = parseIdToken(tokenResponse.id_token);

    // ✅ 4. Upsert user (multi-tenant ready)
    const user = await prisma.user.upsert({
      where: { externalId: claims.oid },
      update: {
        email: claims.preferred_username,
        name: claims.name,
      },
      create: {
        externalId: claims.oid,
        tenantId: claims.tid,
        email: claims.preferred_username,
        name: claims.name,
      },
    });

    // ✅ 5. Create JWT (your app session)
    const appToken = jwt.sign(
      {
        sub: user.id,
        role: user.role,
        tenantId: user.tenantId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // ✅ 6. Redirect back to frontend
    res.redirect(`http://localhost:5173/dashboard?token=${appToken}`);

  } catch (err) {
    console.error("Callback error:", err);
    res.status(500).send("Authentication failed");
  }
});
// ✅ JWT middleware
function auth(req, res, next) {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({ message: "Missing Authorization header" });
  }

  const parts = header.split(" ");

  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return res.status(401).json({ message: "Invalid Authorization format" });
  }

  const token = parts[1];

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// ✅ Protected route
app.get("/api/protected", auth, (req, res) => {
  res.json({
    message: "Access granted ✅",
    user: req.user,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
