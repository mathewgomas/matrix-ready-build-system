import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not configured");
}

export const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
	  console.log("AUTH HEADER:", req.headers.authorization);
console.log("RAW TOKEN:", token);

    const user = await prisma.user.findUnique({
  where: { id: decoded.userId },
  select: {
    id: true,
    email: true,
    name: true,
    plan: true,
    usage: true,
  },
});

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    if (process.env.NODE_ENV === "development") {
  console.log("Authenticated User:", {
    id: user.id,
    email: user.email,
    plan: user.plan,
    usage: user.usage,
  });
}

    req.user = user;

    next();
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Auth Error:", error.message);
    }

    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
};

export const authorize = () => {
  return (req, res, next) => {
    next();
  };
};
