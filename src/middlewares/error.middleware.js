export const globalErrorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Development: show full error details
  if (process.env.NODE_ENV !== "production") {
    return res.status(statusCode).json({
      status: err.status || "error",
      message: err.message,
      stack: err.stack
    });
  }

  // Production: known (operational) errors
  if (err.isOperational) {
    return res.status(statusCode).json({
      status: err.status || "fail",
      message: err.message
    });
  }

  // Production: unknown errors
  console.error("💥 UNEXPECTED ERROR:", err);

  return res.status(500).json({
    status: "error",
    message: "Something went wrong"
  });
};