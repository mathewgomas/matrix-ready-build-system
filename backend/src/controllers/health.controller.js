import { asyncHandler } from "../utils/asyncHandler.js";
import { getHealthStatus } from "../services/health.service.js";
import AppError from "../utils/appError.js";

export const healthCheck = asyncHandler(async (req, res) => {
  const data = getHealthStatus();

  if (!data) {
    throw new AppError("Health service unavailable", 500);
  }

  res.json(data);
});