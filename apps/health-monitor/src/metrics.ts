import client from 'prom-client';

export const register = new client.Registry();

client.collectDefaultMetrics({
  register,
});

export const requestCounter = new client.Counter({
  name: 'health_monitor_requests_total',
  help: 'Total requests',
  registers: [register],
});

export const healthScoreGauge = new client.Gauge({
  name: 'health_monitor_score',
  help: 'Current health score',
  registers: [register],
});
