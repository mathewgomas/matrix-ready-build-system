import { prisma } from './prisma.js';
import dbState from './dbState.js';

export async function attemptReconnect() {
  dbState.reconnectAttempts++;

  try {
    await prisma.$connect();

    dbState.connected = true;
    dbState.lastConnectedAt = new Date().toISOString();
    dbState.lastError = null;
    dbState.reconnectSuccesses++;

    console.log('✅ Database reconnected');

    return true;
  } catch (err) {
    dbState.connected = false;
    dbState.lastError = err.message;

    console.error('❌ Reconnect failed');

    return false;
  }
}
