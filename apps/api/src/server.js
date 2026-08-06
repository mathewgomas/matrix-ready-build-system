import dotenv from 'dotenv';
import path from 'path';

console.log('ENV PATH =', path.resolve('../../.env'));

const envPath = path.resolve('../../.env');

console.log('ENV PATH:', envPath);

const result = dotenv.config({
  path: envPath,
});

console.log(result);

const requiredVars = ['DATABASE_URL', 'JWT_SECRET'];

const missing = requiredVars.filter((key) => !process.env[key]);

console.log('=== Environment Check ===');
console.log('NODE_ENV:', process.env.NODE_ENV || 'missing');
console.log('PORT:', process.env.PORT || '4000');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? 'SET' : 'MISSING');
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'SET' : 'MISSING');
console.log('=========================');

if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

import express from 'express';

const app = express();

import cors from 'cors';
import cookieParser from 'cookie-parser';

import bcrypt from 'bcryptjs';

import dbState from './lib/dbState.js';
import { attemptReconnect } from './lib/database.js';
import prisma from './lib/prisma.js';
import { logRequest } from './lib/logRequest.js';
import dashboardRouter from './routes/dashboard.routes.js';
import metricsRouter from './routes/metrics.js';
import exportRoutes from './routes/export.routes.js';
import paymentRouter from './routes/payment.js';
import userRouter from './routes/user.routes.js';
import authRouter from './routes/auth.routes.js';
import { protect } from './middleware/authMiddleware.js';

// ✅ FIXED CORS (IMPORTANT 🔥)
app.use(
  cors({
    origin: ['http://localhost:3000', 'https://matrix-db.onrender.com'],
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// ✅ ROUTES
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/payment', paymentRouter);
app.use('/api/metrics', metricsRouter);
app.use('/api/export', exportRoutes);
app.use('/api/dashboard', protect, dashboardRouter);

// ✅ HEALTH
app.get('/health', (req, res) => {
  res.status(dbState.connected ? 200 : 503).json({
    success: dbState.connected,
    api: 'running',
    db: dbState.connected ? 'connected' : 'disconnected',
    reconnectAttempts: dbState.reconnectAttempts,
    reconnectSuccesses: dbState.reconnectSuccesses,
    lastConnectedAt: dbState.lastConnectedAt,
    lastCheckAt: dbState.lastCheckAt,
    lastError: dbState.lastError,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});
app.get('/ready', (req, res) => {
  if (!dbState.connected) {
    return res.status(503).json({
      ready: false,
      reason: 'database unavailable',
    });
  }

  res.json({
    ready: true,
  });
});
/**
 * ✅ DB INIT WITH RETRY
 */
async function init() {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      console.log(`DB connect attempt ${attempt}/5`);

      await prisma.$connect();

      dbState.connected = true;
      dbState.lastConnectedAt = new Date().toISOString();
      dbState.lastError = null;

      console.log('✅ DB connected');
      return;
    } catch (err) {
      console.error(`❌ DB connect attempt ${attempt} failed`);

      if (attempt === 5) {
        throw err;
      }

      console.log('Retrying in 10 seconds...');

      await new Promise((r) => setTimeout(r, 10000));
    }
  }
}

setInterval(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    dbState.connected = true;
    dbState.lastCheckAt = new Date().toISOString();
  } catch (err) {
    console.error('❌ Database connection lost');

    dbState.connected = false;
    dbState.lastError = err.message;
    dbState.lastCheckAt = new Date().toISOString();

    console.log('🔄 Attempting reconnect...');

    await attemptReconnect();
  }
}, 30000);

/**
 * ✅ REGISTER
 */
app.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    res.json({ message: 'User registered ✅' });
  } catch (err) {
    console.error(err);

    return res.status(400).json({
      success: false,
      message: 'Server error',
    });
  }
});
app.get('/api/user/me', protect, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    res.json(user);
  } catch (err) {
    console.error('User fetch error:', err);

    res.status(500).json({
      error: 'Failed to fetch user',
    });
  }
});
/**
 * ✅ TEST LOG
 */
app.get('/api/test-log', async (req, res) => {
  const start = Date.now();

  await new Promise((r) => setTimeout(r, 120));

  await logRequest({
    model: 'demo-model',
    method: 'GET',
    path: '/api/test-log',
    status: 200,
    latencyMs: Date.now() - start,
    inputTok: 50,
    outputTok: 80,
  });

  res.json({ message: 'Logged ✅' });
});

app.get('/', (req, res) => {
  return res.json({
    success: true,
    message: 'API is running',
  });
});

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    console.log('🚀 Starting server...');

    await init();
  } catch (err) {
    console.error('❌ Failed to start server', err);

    dbState.connected = false;
    dbState.lastError = err.message;

    if (process.env.NODE_ENV !== 'development') {
      process.exit(1);
    }

    console.warn('⚠️ Development mode: continuing without database');
  }

  app.listen(PORT, () => {
    console.log(`✅ API running on port ${PORT}`);
  });
}

// ✅ GOOGLE USER SYNC
app.post('/users/sync', async (req, res) => {
  try {
    const { email, name } = req.body;

    // ✅ 1. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    // ✅ 2. If exists → return it
    if (existingUser) {
      return res.json(existingUser);
    }

    // ✅ 3. Create new user
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password: 'google-auth', // placeholder (not used)
      },
    });

    res.json(newUser);
  } catch (err) {
    console.error('User sync error:', err);

    res.status(500).json({
      error: 'User sync failed',
    });
  }
});
startServer();
