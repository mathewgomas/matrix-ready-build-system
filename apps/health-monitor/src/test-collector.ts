import { collectSystemMetrics } from './collector.js';

const metrics = await collectSystemMetrics();

console.log(metrics);
