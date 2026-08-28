import { Router } from 'express';
import { prisma, Prisma } from '@repo/database';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
} as const;

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().trim().min(1, 'Name cannot be empty').optional(),
});

// GET / - List users
router.get('/', async (_req, res) => {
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

// GET /:id - Fetch single user
router.get('/:id', async (req, res) => {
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

// POST / - Create a new user with Zod validation
router.post('/', validateBody(createUserSchema), async (req, res) => {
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
});

export default router;
