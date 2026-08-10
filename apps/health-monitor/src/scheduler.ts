import cron from 'node-cron';

import { collectSystemMetrics } from './collector.js';

import { cpuScore, memoryScore, calculateHealthScore } from './scoring.js';

import { saveHealthMetric } from './database.js';

import { healthScoreGauge } from './metrics.js';

export async function saveCurrentSnapshot() {
  const { cpuUsage, memoryUsage } = await collectSystemMetrics();

  const score = calculateHealthScore(
    100, // response score
    100, // error score
    cpuScore(cpuUsage),
    memoryScore(memoryUsage),
    100 // db score
  );

  healthScoreGauge.set(score);

  await saveHealthMetric(cpuUsage, memoryUsage, score);

  console.log('✅ Initial snapshot saved', {
    cpuUsage,
    memoryUsage,
    score,
  });
}

export function startScheduler() {
  cron.schedule('*/5 * * * *', async () => {
    try {
      const { cpuUsage, memoryUsage } = await collectSystemMetrics();

      const score = calculateHealthScore(
        100,
        100,
        cpuScore(cpuUsage),
        memoryScore(memoryUsage),
        100
      );

      healthScoreGauge.set(score);

      await saveHealthMetric(cpuUsage, memoryUsage, score);

      console.log('✅ Scheduled snapshot saved', {
        cpuUsage,
        memoryUsage,
        score,
      });
    } catch (error) {
      console.error('❌ Failed to save health snapshot', error);
    }
  });
}
