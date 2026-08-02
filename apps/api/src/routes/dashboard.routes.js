import express from 'express';
import prisma from '../lib/prisma.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = req.user;

    console.log('✅ User found:', user);

    return res.json({
      user,
      stats: {
        revenue: 1000,
        users: 50,
        orders: 25,
      },
      chart: [],
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
