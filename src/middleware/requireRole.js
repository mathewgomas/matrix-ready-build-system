/**
 * Authorization middleware
 * Ensures the logged-in user has the required role
 */
export function requireRole(requiredRole) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    if (req.session.user.role !== requiredRole) {
      return res.status(403).json({
        error: "Insufficient permissions",
      });
    }

    next();
  };
}

