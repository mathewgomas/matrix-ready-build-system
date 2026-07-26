import express from 'express';
import prisma from '../lib/prisma.js';
import { getProfile } from '../controllers/user.controller.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// ✅ GET PROFILE
router.get('/profile', protect, getProfile);

// ✅ UPDATE PROFILE
router.put('/profile', protect, async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'development') {
      console.log('USER:', req.user);
      console.log('BODY:', req.body);
    }

    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name is required',
      });
    }

    const user = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data: {
        name,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        plan: true,
        usage: true,
      },
    });

    return res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (err) {
    console.error('🔥 Profile update error:', err);

    return res.status(500).json({
      success: false,
      message: 'Profile update failed',
    });
  }
});

// ✅ CURRENT USER
router.get('/me', protect, (req, res) => {
  return res.json({
    success: true,
    data: req.user,
  });
});

export default router;
