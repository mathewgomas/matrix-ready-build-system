export const requirePro = (req, res, next) => {
  if (!req.user || req.user.plan !== "PRO") {
    return res.status(403).json({
      error: "Upgrade to PRO to access this feature",
    });
  }

  next();
};
