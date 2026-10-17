import { execSync, spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(currentDir, '..');
const repoRoot = path.resolve(appDir, '../..');
const setupScript = path.resolve(repoRoot, 'scripts/setup-health-monitor.sh');

dotenv.config({
  path: path.resolve(appDir, '.env.test'),
  quiet: true,
});

let server: ReturnType<typeof spawn>;

async function waitForServer(url: string, timeoutMs = 30000): Promise<void> {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url);

      if (response.ok) {
        return;
      }
    } catch {}

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error(`Server did not become ready: ${url}`);
}

export default async function globalSetup() {
  try {
    execSync(`bash "${setupScript}"`, { stdio: 'inherit' });
  } catch (error) {
    throw new Error('Failed to prepare PostgreSQL');
  }

  try {
    execSync('fuser -k 3001/tcp 2>/dev/null || true');
  } catch {}

  server = spawn('tsx', ['src/index.ts'], {
    cwd: appDir,
    shell: true,
    detached: true,
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: 'postgresql://health:health@localhost:5432/health_monitor',
      NODE_ENV: 'test',
    },
  });

  await waitForServer('http://localhost:3001/health');

  return async () => {
    try {
      if (server?.pid) {
        process.kill(-server.pid, 'SIGTERM');
      }
    } catch {}

    try {
      execSync('fuser -k 3001/tcp 2>/dev/null || true');
    } catch {}
  };
}
