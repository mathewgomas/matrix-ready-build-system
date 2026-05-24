import express from "express";

const app = express();
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Basic route
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

// ✅ First API route
app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello from API 🚀" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
