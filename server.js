import express from "express";
import routes from "./routes/index.js";

const app = express();

app.use(express.json());
app.use(routes);

const server = app.listen(4000, "127.0.0.1", () => {
  console.log("✅ Backend running at http://localhost:4000");
});

/**
 * ✅ Keep Node 22 event loop alive explicitly
 * (harmless, production-safe, removable later)
 */
setInterval(() => {}, 1 << 30);

// Diagnostics (optional but recommended)
process.on("exit", (code) => {
  console.log("👋 Process exiting with code", code);
});

process.on("unhandledRejection", (err) => {
  console.error("🔥 Unhandled Rejection:", err);
});

process.on("uncaughtException", (err) => {
  console.error("🔥 Uncaught Exception:", err);
});