import client from 'prom-client';
import type { Request, Response, NextFunction } from 'express';

export const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: 'qualityops_' });

export const experimentVariantRequestsTotal = new client.Counter({
  name: 'experiment_variant_requests_total',
  help: 'Total number of inference requests routed to an experiment variant',
  labelNames: ['experiment_id', 'variant_id', 'model'],
  registers: [register],
});

export const experimentVariantLatencyMs = new client.Histogram({
  name: 'experiment_variant_latency_ms',
  help: 'Latency distribution of experiment variant model invocations in milliseconds',
  labelNames: ['variant_id', 'model'],
  buckets: [50, 100, 200, 300, 500, 1000, 2000],
  registers: [register],
});

export const experimentVariantWinRate = new client.Gauge({
  name: 'experiment_variant_win_rate',
  help: 'Current statistical win rate percentage for an experiment variant',
  labelNames: ['variant_id', 'model'],
  registers: [register],
});

export const experimentVariantHallucinationRate = new client.Gauge({
  name: 'experiment_variant_hallucination_rate',
  help: 'Hallucination rate evaluation for an experiment variant (0.0 to 1.0)',
  labelNames: ['variant_id', 'model'],
  registers: [register],
});

export const experimentVariantTokenCost = new client.Gauge({
  name: 'experiment_variant_token_cost',
  help: 'Average cost per request in USD for an experiment variant',
  labelNames: ['variant_id', 'model'],
  registers: [register],
});

export const finopsCostTotal = new client.Counter({
  name: 'finops_cost_total',
  help: 'Total cumulative inference cost in USD',
  labelNames: ['tenant', 'provider', 'model'],
  registers: [register],
});

export const finopsTokensTotal = new client.Counter({
  name: 'finops_tokens_total',
  help: 'Total cumulative tokens consumed (prompt + completion)',
  labelNames: ['tenant', 'provider', 'model', 'type'],
  registers: [register],
});

export const finopsRequestsTotal = new client.Counter({
  name: 'finops_requests_total',
  help: 'Total number of inference requests evaluated for cost',
  labelNames: ['tenant', 'provider', 'model'],
  registers: [register],
});

export const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests processed',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Histogram of HTTP request durations in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

export const databaseConnectionStatus = new client.Gauge({
  name: 'database_connection_status',
  help: 'Database connection status (1 = connected, 0 = disconnected)',
  registers: [register],
});

export function httpMetricsMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.path === '/metrics') {
    return next();
  }

  const start = process.hrtime();

  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(start);
    const durationInSeconds = seconds + nanoseconds / 1e9;
    const route = req.baseUrl || req.route?.path || req.path || 'unknown';
    const status = String(res.statusCode);

    httpRequestsTotal.inc({ method: req.method, route, status });
    httpRequestDurationSeconds.observe({ method: req.method, route, status }, durationInSeconds);
  });

  next();
}
