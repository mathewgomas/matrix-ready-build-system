import { limitFor } from './lib/rateLimitConfig.js';
import './telemetry.js';
import { tracingMiddleware } from './middleware/tracingMiddleware.js';
import { finopsMiddleware } from './middleware/finopsMiddleware.js';
import { getPrometheusMetrics } from './services/metrics.service.js';
import cookieParser from 'cookie-parser';
import express from 'express';
import cors from 'cors';
import { corsOptions, corsErrorHandler } from './config/cors.js';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRouter from './routes/auth.routes.js';
import userRouter from './routes/user.routes.js';
import { executiveRouter } from './routes/executive.routes.js';
import { qualityRouter } from './routes/quality.routes.js';
import { aiRouter } from './routes/ai.routes.js';
import { releaseRouter } from './routes/release.routes.js';
import { billingRouter } from './routes/billing.routes.js';
import { reliabilityRouter } from './routes/reliability.routes.js';
import { finopsRouter } from './routes/finops.routes.js';
import { governanceRouter } from './routes/governance.routes.js';
import { experimentsRouter } from './routes/experiments.routes.js';
import securityRouter from './routes/security.routes.js';
import { httpMetricsMiddleware } from './metrics.js';
import { complianceAutomationService } from './services/governance/compliance-automation.service.js';
import { governanceRouter as adminGovernanceRouter } from './routes/admin/governance.routes.js';
import { protect } from './middleware/authMiddleware.js';
import { RequestHandler } from 'express';

export const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 4000;

// Security & Observability Middleware Pipeline
app.use(helmet());
app.use(tracingMiddleware);
app.use(finopsMiddleware);
app.use(cors(corsOptions));
app.use(express.json({ limit: '500kb' }));
app.use(cookieParser());
app.use(httpMetricsMiddleware);

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: limitFor(300),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again later.' },
});
app.use('/api', apiLimiter as unknown as RequestHandler);

// Health & Telemetry
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/metrics', async (_req, res) => {
  try {
    res.setHeader('Content-Type', 'text/plain; version=0.0.4');
    res.send(await getPrometheusMetrics());
  } catch (err) {
    res.status(500).send(String(err));
  }
});

// Route Handlers
app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/executive', executiveRouter);
app.use('/api/quality', qualityRouter);
app.use('/api/ai', aiRouter);
app.use('/api/releases', releaseRouter);
app.use('/api/billing', billingRouter);
app.use('/api/reliability', reliabilityRouter);
app.use('/api/finops', finopsRouter);
app.use('/api/governance', governanceRouter);
app.use('/api/experiments', experimentsRouter);

app.use('/api/admin/security', securityRouter);

app.use('/api/admin/governance', protect, adminGovernanceRouter);

app.use(corsErrorHandler);

// Start Server only when executed directly (not when imported in tests)
if (process.env.NODE_ENV !== 'test' || process.env.E2E === 'true') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[API] Server running on http://localhost:${PORT}`);
    // Start 6-hour recurring compliance audit & SLA breach sweep
    complianceAutomationService.startScheduler();
  });
}

export default app;
