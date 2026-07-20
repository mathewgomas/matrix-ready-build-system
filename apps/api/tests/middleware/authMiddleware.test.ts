import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";
import { protect } from "../../src/middleware/authMiddleware.js";
import prisma from "../../src/lib/prisma.js";

vi.mock("../../src/lib/prisma.js", () => ({
  default: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("jsonwebtoken", () => ({
  default: {
    verify: vi.fn(),
  },
}));

describe("protect middleware", () => {
  it("should reject users that do not exist", async () => {
    (jwt.verify as any).mockReturnValue({
      userId: 123,
    });

    (prisma.user.findUnique as any).mockResolvedValue(null);

    const req = {
      headers: {
        authorization: "Bearer fake-token",
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const next = vi.fn();

    await protect(req as any, res as any, next);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "User not found",
    });

    expect(next).not.toHaveBeenCalled();
  });

  it("should reject invalid tokens", async () => {
    (jwt.verify as any).mockImplementation(() => {
      throw new Error("Invalid token");
    });

    const req = {
      headers: {
        authorization: "Bearer bad-token",
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const next = vi.fn();

    await protect(req as any, res as any, next);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Invalid token",
    });

    expect(next).not.toHaveBeenCalled();
  });

  it("should reject unauthenticated requests", async () => {
    const req = {
      headers: {},
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const next = vi.fn();

    await protect(req as any, res as any, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("should allow authenticated users", async () => {
    (jwt.verify as any).mockReturnValue({
      userId: 123,
    });

    (prisma.user.findUnique as any).mockResolvedValue({
      id: 123,
      email: "test@example.com",
      name: "Test User",
      plan: "pro",
      usage: 0,
    });

    const req = {
      headers: {
        authorization: "Bearer fake-token",
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const next = vi.fn();

    await protect(req as any, res as any, next);

    expect(next).toHaveBeenCalledOnce();
  });
});
