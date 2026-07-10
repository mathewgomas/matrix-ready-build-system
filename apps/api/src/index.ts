import "dotenv/config";
import express from "express";
import userRoutes from "./routes/user.routes.js";

const app = express();

// Middleware
app.use(express.json());

// Routes
app.use("/user", userRoutes);
app.get("/test", (req, res) => {
  res.send("TEST OK");
});

// Port
const PORT = process.env.PORT || 3001;

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
