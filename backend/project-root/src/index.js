import express from "express";

const app = express();
app.use(express.json());

// ✅ Fake database
let users = [
  { id: 1, name: "Mathew" },
  { id: 2, name: "John" }
];

// ✅ Health check
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// ✅ Basic route
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

// ✅ Hello API
app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello from API 🚀" });
});

// ✅ Get all users
app.get("/api/users", (req, res) => {
  res.json(users);
});

// ✅ Get user by ID
app.get("/api/users/:id", (req, res) => {
  const user = users.find(u => u.id == req.params.id);

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});
// ✅ Create a new user
app.post("/api/users", (req, res) => {
  // Get data from request
  const { name } = req.body;

  // Validate input
  if (!name) {
    return res.status(400).json({ error: "Name is required" });
  }

  // Create new user
  const newUser = {
    id: users.length + 1,
    name
  };

  // Add to "database"
  users.push(newUser);

  // Return response
  res.status(201).json(newUser);
});
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Server running on port ${PORT}`);
});

