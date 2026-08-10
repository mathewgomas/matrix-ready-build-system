import si from 'systeminformation';

export async function collectSystemMetrics() {
  const load = await si.currentLoad();
  const memory = await si.mem();

  const cpuUsage = Number(load.currentLoad.toFixed(2));

  const memoryUsage = Number(((memory.used / memory.total) * 100).toFixed(2));

  return {
    cpuUsage,
    memoryUsage,
  };
}
