export interface User {
  id: string;
  name: string;
  email: string;
}

export const apiClient = {
  version: '0.0.0',

  getBaseUrl() {
    return (
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.API_URL ||
      'http://localhost:4000'
    );
  }
};
