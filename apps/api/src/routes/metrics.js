import express from 'express';
import prisma from '../lib/prisma.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// SUMMARY
router.get('/summary', protect, async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();

    return res.json({
      success: true,
      data: {
        total: 0,
        tokens: 0,
        avgMs: 0,
        successRate: 100,
        users: totalUsers,
        orders: 0,
        revenue: 0,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: 'Failed summary',
    });
  }
});

// RECENT
router.get('/recent', protect, async (req, res) => {
  return res.json({
    success: true,
    data: [],
  });
});

// MODEL SHARE
router.get('/model-share', protect, async (req, res) => {
  return res.json({
    success: true,
    data: [],
  });
});

// TIMESERIES
router.get('/timeseries', protect, async (req, res) => {
  return res.json({
    success: true,
    data: [
      {
        time: '00:00:00',
        requests: 1,
        tokens: 0,
        latency: 0,
      },
    ],
  });
});

export default router;
