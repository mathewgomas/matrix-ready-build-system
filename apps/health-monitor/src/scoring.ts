export function responseScore(ms: number): number {
  if (ms < 200) return 100;
  if (ms < 500) return 80;
  if (ms < 1000) return 50;
  return 20;
}

export function errorScore(rate: number): number {
  if (rate < 1) return 100;
  if (rate < 3) return 70;
  return 20;
}

export function cpuScore(cpu: number): number {
  if (cpu < 60) return 100;
  if (cpu < 80) return 75;
  return 40;
}

export function memoryScore(memory: number): number {
  if (memory < 70) return 100;
  if (memory < 85) return 75;
  return 40;
}

export function dbScore(latency: number): number {
  if (latency < 100) return 100;
  if (latency < 300) return 70;
  return 30;
}

export function calculateHealthScore(
  response: number,
  error: number,
  cpu: number,
  memory: number,
  db: number
): number {
  return response * 0.3 + error * 0.3 + cpu * 0.15 + memory * 0.15 + db * 0.1;
}
