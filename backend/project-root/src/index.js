import express from "express";

const app = express();
app.use(express.json());

// ✅ Health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// ✅ Basic route
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

const PORT = process.env.PORT || 3000;

// ✅ IMPORTANT: listen on 0.0.0.0 for Render
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
