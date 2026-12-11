import { Router, Request, Response } from 'express';
import { prisma, Prisma } from '@repo/database';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { protect } from '../middleware/authMiddleware.js';
import { requirePermission } from '../middleware/authorize.js';
import { requireCsrfAndOrigin } from '../middleware/csrf.js';
import { Permissions } from '../auth/permissions.js';

const router = Router();

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
} as const;

type AuthenticatedProfileUser = {
  id?: string;
  userId?: string;
  email: string;
  name?: string | null;
  plan?: string;
  role?: string;
  usage?: number;
  createdAt?: Date | string;
};

function toUserProfileResponse(user: AuthenticatedProfileUser) {
  const resolvedId = user.id ?? user.userId ?? '';
  return {
    id: resolvedId,
    userId: resolvedId,
    email: user.email,
    name: user.name ?? null,
    plan: user.plan ?? 'FREE',
    role: user.role ?? user.plan ?? 'FREE',
    usage: user.usage ?? 0,
    ...(user.createdAt !== undefined ? { createdAt: user.createdAt } : {}),
  };
}

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().trim().min(1, 'Name cannot be empty').optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty'),
});

// ─── AUTHENTICATED USER ENDPOINTS (Must precede /:id) ───────────────

// GET /api/users/me
router.get(
  '/me',
  protect,
  requirePermission(Permissions.USER_VIEW),
  (req: Request, res: Response) => {
    res.json({
      success: true,
      data: toUserProfileResponse(req.user as AuthenticatedProfileUser),
    });
  }
);

// GET /api/users/profile
router.get(
  '/profile',
  protect,
  requirePermission(Permissions.USER_VIEW),
  (req: Request, res: Response) => {
    res.json({
      success: true,
      data: toUserProfileResponse(req.user as AuthenticatedProfileUser),
    });
  }
);

// PUT /api/users/profile (State-changing: requires Auth + CSRF/Origin validation)
router.put(
  '/profile',
  protect,
  requirePermission(Permissions.USER_VIEW),
  requireCsrfAndOrigin,
  validateBody(updateProfileSchema),
  async (req: Request, res: Response) => {
    try {
      const { name } = req.body as z.infer<typeof updateProfileSchema>;
      const userId =
        (req.user as { id?: string; userId?: string }).id ||
        (req.user as { id?: string; userId?: string }).userId!;

      const user = await prisma.user.update({
        where: { id: userId },
        data: { name },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: user,
      });
    } catch (err) {
      console.error('🔥 Profile update error:', err);
      res.status(500).json({
        success: false,
        message: 'Profile update failed',
      });
    }
  }
);

// ─── GENERAL CRUD & USER MANAGEMENT ENDPOINTS ───────────────────────

// GET /api/users - List users (Protected: requires user:view)
router.get('/', protect, requirePermission(Permissions.USER_VIEW), async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: safeUserSelect,
    });
    res.json(users);
  } catch (error: unknown) {
    console.error('Failed to fetch users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// GET /api/users/:id - Fetch single user by ID (Protected: requires user:view)
router.get('/:id', protect, requirePermission(Permissions.USER_VIEW), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: safeUserSelect,
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error: unknown) {
    console.error('Failed to fetch user:', error);
    res.status(500).json({ message: 'Failed to fetch user' });
  }
});

// POST /api/users - Create/invite user (Admin-only: requires user:manage)
router.post(
  '/',
  protect,
  requirePermission(Permissions.USER_MANAGE),
  validateBody(createUserSchema),
  async (req, res) => {
    try {
      const { email, password, name } = req.body as z.infer<typeof createUserSchema>;

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
        },
        select: safeUserSelect,
      });

      res.status(201).json(newUser);
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        res.status(409).json({ message: 'Email already registered' });
        return;
      }
      console.error('Failed to create user:', error);
      res.status(500).json({ message: 'Failed to create user' });
    }
  }
);

export default router;
