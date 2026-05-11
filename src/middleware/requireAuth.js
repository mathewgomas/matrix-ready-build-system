export function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    console.warn("[AUDIT] Unauthorized access attempt", {
      path: req.originalUrl,
      ip: req.ip,
      method: req.method, // ✅ NEW FIELD (this is the change)
    });

    return res.status(401).json({
      error: "Authentication required",
    });
  }

  next();
}
