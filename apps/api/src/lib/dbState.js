const dbState = {
  connected: false,
  lastConnectedAt: null,
  lastCheckAt: null,
  lastError: null,
  reconnectAttempts: 0,
  reconnectSuccesses: 0,
};

export default dbState;
