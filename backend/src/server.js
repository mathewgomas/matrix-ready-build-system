import "./config/env.js";
import express from "express";
import session from "express-session";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import routes from "./routes/index.js";

const app = express();

app.use(express.json());

// ✅ SESSION (env already validated in config/env.js)
app.use(
  session({
    name: "sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax", // ✅ REQUIRED for Entra redirects
      secure: process.env.NODE_ENV === "production",
    },
  })
);

// ✅ cookie-parser AFTER session
app.use(cookieParser());

// ✅ HEALTH CHECK (Render / load balancers)
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// ✅ ROOT INFO
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "backend",
    environment: process.env.NODE_ENV ?? "development",
    auth: {
      login: "/auth/login",
      logout: "/auth/logout",
    },
    api: {
      currentUser: "/api/users/me",
    },
  });
});

// ✅ AUTH & API ROUTES
app.use("/auth", authRoutes);
app.use("/api", routes);

// ✅ START SERVER
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
});
