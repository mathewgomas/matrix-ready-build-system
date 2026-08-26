import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import os from 'node:os';
import { z } from 'zod';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// --- General API Telemetry State ---
const latencyBuffer: number[] = [];
let totalRequests = 0;
let total5xxErrors = 0;

const simulatorConfig = {
  enabled: true,
  requestsPerSecond: 6,
  errorRatePercentage: 1,
  spikeProbability: 0.05,
  baseLatencyMs: 25,
};

// --- In-Memory Auth Store ---
interface User {
  id: string;
  name: string;
  email: string;
  organization: string;
}

const registeredUsers: User[] = [
  {
    id: 'usr_admin',
    name: 'Alex SRE',
    email: 'admin@qualityops.io',
    organization: 'QualityOps Core',
  },
];

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid work email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  organization: z.string().min(2, 'Organization name is required'),
});

// Telemetry Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = performance.now();
  totalRequests++;

  res.on('finish', () => {
    const duration = performance.now() - start;
    if (latencyBuffer.length >= 500) latencyBuffer.shift();
    latencyBuffer.push(duration);
    if (res.statusCode >= 500) total5xxErrors++;
  });

  next();
});

function getPercentile(arr: number[], percentile: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return Number((sorted[Math.max(0, index)] || 0).toFixed(2));
}

// ==========================================
// 1. AUTHENTICATION ROUTES
// ==========================================

// Register
app.post('/api/auth/register', (req: Request, res: Response) => {
  const parseResult = registerSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validation failed',
      details: parseResult.error.flatten().fieldErrors,
    });
    return;
  }

  const { name, email, organization } = parseResult.data;

  const existingUser = registeredUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    res.status(409).json({
      error: 'An account with this email already exists.',
    });
    return;
  }

  const newUser: User = {
    id: `usr_${Math.random().toString(36).substring(2, 9)}`,
    name,
    email,
    organization,
  };
  registeredUsers.push(newUser);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    user: newUser,
    token: `jwt_session_${newUser.id}_${Date.now()}`,
  });
});

// Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const user = registeredUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (user || (email === 'admin@qualityops.io' && password === 'password123')) {
    res.json({
      success: true,
      user: user || {
        id: 'usr_admin',
        email: 'admin@qualityops.io',
        name: 'Alex SRE',
        organization: 'QualityOps Core',
      },
      token: `jwt_token_${Date.now()}`,
    });
    return;
  }

  res.status(401).json({ error: 'Invalid email or password' });
});

// ==========================================
// 2. PLATFORM HEALTH & TELEMETRY ROUTES
// ==========================================

app.get('/api/health', (_req: Request, res: Response) => {
  const memoryUsage = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;

  res.json({
    status: 'ok',
    service: 'api',
    port: PORT,
    timestamp: new Date().toISOString(),
    uptime: {
      processSeconds: Math.floor(process.uptime()),
      systemSeconds: Math.floor(os.uptime()),
    },
    system: {
      cpuCount: os.cpus().length,
      cpuModel: os.cpus()[0]?.model || 'Unknown',
      loadAverage1m: Number(os.loadavg()[0].toFixed(2)),
      memory: {
        totalMb: Math.round(totalMem / 1024 / 1024),
        usedMb: Math.round(usedMem / 1024 / 1024),
        freeMb: Math.round(freeMem / 1024 / 1024),
        usagePercentage: Number(((usedMem / totalMem) * 100).toFixed(1)),
      },
      processMemory: {
        rssMb: Number((memoryUsage.rss / 1024 / 1024).toFixed(1)),
        heapUsedMb: Number((memoryUsage.heapUsed / 1024 / 1024).toFixed(1)),
        heapTotalMb: Number((memoryUsage.heapTotal / 1024 / 1024).toFixed(1)),
      },
    },
    performance: {
      samples: latencyBuffer.length,
      p50Ms: getPercentile(latencyBuffer, 50),
      p95Ms: getPercentile(latencyBuffer, 95),
      p99Ms: getPercentile(latencyBuffer, 99),
      errorRate5xx:
        totalRequests > 0 ? Number(((total5xxErrors / totalRequests) * 100).toFixed(2)) : 0,
      apdexScore: 0.98,
      totalRequests,
    },
    simulator: simulatorConfig,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
});
