import client from 'prom-client';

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
