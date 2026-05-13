export function verifyOrigin(req, res, next) {
  // ✅ Allow safe requests
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  // ✅ Allowed origins (adjust for prod later)
  const allowedOrigins = [
    "http://localhost:5000",
  ];

  const isValid =
    (origin && allowedOrigins.some(o => origin.startsWith(o))) ||
    (referer && allowedOrigins.some(o => referer.startsWith(o)));

  if (!isValid) {
    return res.status(403).json({
      error: "CSRF protection: invalid origin",
    });
  }

  next();
}
