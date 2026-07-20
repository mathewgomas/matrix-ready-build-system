import { describe, it, expect, vi } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { login, register } from "../../src/controllers/authController.js";
import prisma from "../../src/lib/prisma.js";

vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn(),
  },
}));

vi.mock("../../src/lib/prisma.js", () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    compare: vi.fn(),
    hash: vi.fn(),
  },
}));

describe("login", () => {
  it("returns token for valid credentials", async () => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 1,
      email: "test@example.com",
      password: "hashed-password",
    });

    (bcrypt.compare as any).mockResolvedValue(true);

    (jwt.sign as any).mockReturnValue("fake-jwt-token");

    const req = {
      body: {
        email: "test@example.com",
        password: "password123",
      },
    };

    const res = {
      json: vi.fn(),
    };

    await login(req as any, res as any);

    expect(jwt.sign).toHaveBeenCalled();

    expect(res.json).toHaveBeenCalledWith({
      token: "fake-jwt-token",
      user: {
        id: 1,
        email: "test@example.com",
        password: "hashed-password",
      },
    });
  });
  it("returns 401 when user does not exist", async () => {
    (prisma.user.findUnique as any).mockResolvedValue(null);

    const req = {
      body: {
        email: "missing@example.com",
        password: "password123",
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    await login(req as any, res as any);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      error: "User not found",
    });
  });

  it("returns 401 for invalid passwords", async () => {
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 1,
      email: "test@example.com",
      password: "hashed-password",
    });

    (bcrypt.compare as any).mockResolvedValue(false);

    const req = {
      body: {
        email: "test@example.com",
        password: "wrong-password",
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    await login(req as any, res as any);

    expect(res.status).toHaveBeenCalledWith(401);

    expect(res.json).toHaveBeenCalledWith({
      error: "Invalid password",
    });
  });
});

describe("register", () => {
  it("creates a new user", async () => {
    (bcrypt.hash as any).mockResolvedValue("hashed-password");

    (prisma.user.create as any).mockResolvedValue({
      id: 1,
      email: "test@example.com",
      password: "hashed-password",
      name: "Mathew",
    });

    const req = {
      body: {
        email: "test@example.com",
        password: "password123",
        name: "Mathew",
      },
    };

    const res = {
      json: vi.fn(),
    };

    await register(req as any, res as any);

    expect(bcrypt.hash).toHaveBeenCalledWith("password123", 10);

    expect(prisma.user.create).toHaveBeenCalled();

    expect(res.json).toHaveBeenCalledWith({
      user: {
        id: 1,
        email: "test@example.com",
        password: "hashed-password",
        name: "Mathew",
      },
    });
  });
  it("returns 500 when registration fails", async () => {
    (bcrypt.hash as any).mockResolvedValue("hashed-password");

    (prisma.user.create as any).mockRejectedValue(new Error("Database error"));

    const req = {
      body: {
        email: "test@example.com",
        password: "password123",
        name: "Mathew",
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    await register(req as any, res as any);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      error: "Register failed",
    });
  });
});
