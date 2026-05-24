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

// ✅ API route
app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello from API 🚀" });
});

// ✅ Fake data
let users = [
  { id: 1, name: "Mathew" },
  { id: 2, name: "John" }
];

// ✅ Get all users
app.get("/api/users", (req, res) => {
  res.json(users);
});

// ✅ Create user
app.post("/api/users", (req, res) => {
  const newUser = {
    id: users.length + 1,
    name: req.body.name
  };

  users.push(newUser);

  res.status(201).json(newUser);
});
// ✅ Get user by ID
app.get("/api/users/:id", (req, res) => {
  const user = users.find(u => u.id == req.params.id);

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});
