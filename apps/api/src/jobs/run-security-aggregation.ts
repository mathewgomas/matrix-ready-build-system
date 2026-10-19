import { aggregateSecurityMetrics } from './aggregate-security-metrics.job.js';

aggregateSecurityMetrics()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
