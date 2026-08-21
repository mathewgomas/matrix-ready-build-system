import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
app.use(express.json());

app.use(
  cors({
    origin: [
      'http://localhost:3001',
      'http://localhost:5173',
      'https://matrix-frontend.onrender.com',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// ✅ Handle preflight manually (IMPORTANT)
app.options('*', cors());
app.use(express.json());

// ✅ Fake database (temporary)
let users = [{ id: 1, name: 'Mathew', email: 'mathew@test.com', password: '123456' }];

// ✅ Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// ✅ Basic route
app.get('/', (req, res) => {
  res.send('Backend is running 🚀');
});

// ✅ Get all users
app.get('/api/users', (req, res) => {
  res.json(users);
});

// ✅ REGISTER
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields required' });
  }

  const existing = users.find((u) => u.email === email);

  if (existing) {
    return res.status(400).json({ error: 'Email already exists' });
  }

  const hashed = await bcrypt.hash(password, 10);

  const newUser = {
    id: users.length + 1,
    name,
    email,
    password: hashed,
  };

  users.push(newUser);

  res.status(201).json({ message: 'User registered ✅' });
});

// ✅ LOGIN
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email);

  if (!user) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password);

  if (!valid) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { userId: user.id },
    'secret123', // use ENV later
    { expiresIn: '1d' }
  );

  res.json({ token });
});

// ✅ Protected route
function auth(req, res, next) {
  const header = req.headers.authorization;

  if (!header) return res.status(401).json({ error: 'No token' });

  const token = header.split(' ')[1];

  try {
    jwt.verify(token, 'secret123');
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

app.get('/api/profile', auth, (req, res) => {
  res.json({ message: 'Protected route ✅' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running on port ${PORT}`);
});
