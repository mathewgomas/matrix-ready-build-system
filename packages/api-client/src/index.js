export const apiClient = {
  version: '1.0.0',
  getBaseUrl: () => process.env.API_BASE_URL || 'http://localhost:3000/api',
};
