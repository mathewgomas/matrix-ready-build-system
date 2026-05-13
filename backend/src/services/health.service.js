export const getHealthStatus = () => {
  return {
    status: "OK",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString()
  };
};