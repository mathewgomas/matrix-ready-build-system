import './telemetry.js';
import { tracingMiddleware } from './middleware/tracingMiddleware.js';
import { finopsMiddleware } from './middleware/finopsMiddleware.js';
import { getPrometheusMetrics } from './services/metrics.service.js';
import cookieParser from 'cookie-parser';
import express from 'express';
import cors from 'cors';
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
import { httpMetricsMiddleware } from './metrics.js';

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 4000;

app.use(tracingMiddleware);
app.use(finopsMiddleware);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(httpMetricsMiddleware);
app.use(tracingMiddleware);
app.use(finopsMiddleware);

app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);

app.get('/metrics', async (_req, res) => {
  try {
    res.setHeader('Content-Type', 'text/plain; version=0.0.4');
    res.send(await getPrometheusMetrics());
  } catch (err) {
    res.status(500).send(String(err));
  }
});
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

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[API] Server running on http://localhost:${PORT}`);
});

export default app;
