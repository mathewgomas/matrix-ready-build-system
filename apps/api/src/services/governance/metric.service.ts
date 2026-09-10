import { governanceRepository, type RecordMetricInput } from '@repo/database';

export class MetricService {
  async recordMetric(data: RecordMetricInput) {
    return governanceRepository.recordMetric(data);
  }

  async getMetricHistory(key: string) {
    return governanceRepository.getMetricHistory(key);
  }

  async latestMetric(key: string) {
    const metrics = await governanceRepository.getMetricHistory(key);

    return metrics[0] ?? null;
  }
}

export const metricService = new MetricService();
