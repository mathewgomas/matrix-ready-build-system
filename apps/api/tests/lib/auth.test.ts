import { describe, it, expect, vi } from "vitest";
import jwt from "jsonwebtoken";
import { requireAuth } from "../../src/lib/auth.js";
import { requirePro } from "../../src/middleware/requirePro.js";

vi.mock("jsonwebtoken", () => ({
  default: {
    verify: vi.fn(),
  },
}));

it("rejects requests without a token", () => {
  const req = {
    headers: {},
  };

  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };

  const next = vi.fn();

  requireAuth(req as any, res as any, next);

  expect(res.status).toHaveBeenCalledWith(401);

  expect(res.json).toHaveBeenCalledWith({
    error: "No token provided",
  });

  expect(next).not.toHaveBeenCalled();
});

it("allows requests with a valid token", () => {
  (jwt.verify as any).mockReturnValue({
    userId: 123,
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

  requireAuth(req as any, res as any, next);

  expect(req.user).toEqual({
    id: 123,
  });

  expect(next).toHaveBeenCalledOnce();
});

it("rejects invalid tokens", () => {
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

  requireAuth(req as any, res as any, next);

  expect(res.status).toHaveBeenCalledWith(401);

  expect(res.json).toHaveBeenCalledWith({
    error: "Invalid token",
  });

  expect(next).not.toHaveBeenCalled();
});


