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

// ✅ Create user
app.post("/api/users", (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: "Name is required" });
  }

  const newUser = {
    id: users.length + 1,
    name
  };

  users.push(newUser);

  res.status(201).json(newUser);
});

// ✅ Update user
app.put("/api/users/:id", (req, res) => {
  const { name } = req.body;

  const user = users.find(u => u.id == req.params.id);

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  if (!name) {
    return res.status(400).json({ error: "Name is required" });
  }

  user.name = name;

  res.json(user);
});

// ✅ Delete user
app.delete("/api/users/:id", (req, res) => {
  const index = users.findIndex(u => u.id == req.params.id);

  // If user not found
  if (index === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  // Remove user
  users.splice(index, 1);

  // Return success message
  res.json({ message: "User deleted successfully" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Server running on port ${PORT}`);
});
