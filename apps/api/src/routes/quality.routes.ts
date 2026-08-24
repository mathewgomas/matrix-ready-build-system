import express, { type Request, type Response } from 'express';

// Import the configured instance that safely loads dotenv first
import { prisma } from '../lib/prisma.js';

const router = express.Router();

/**
 * GET /api/quality
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    const metrics = await prisma.qualityMetric.findMany({
      orderBy: { week: 'asc' },
    });

    return res.status(200).json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    console.error('Error fetching quality metrics:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch quality metrics',
    });
  }
});

/**
 * GET /api/quality/:week
 */
router.get('/:week', async (req: Request<{ week: string }>, res: Response) => {
  const week = String(req.params.week);

  if (!/^\d{4}-W\d{2}$/.test(week)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid week format. Must be YYYY-WNN (e.g., 2026-W32)',
    });
  }

  try {
    const metric = await prisma.qualityMetric.findUnique({
      where: { week },
    });

    if (!metric) {
      return res.status(404).json({
        success: false,
        error: `No quality metrics found for week ${week}`,
      });
    }

    return res.status(200).json({
      success: true,
      data: metric,
    });
  } catch (error) {
    console.error(`Error fetching metrics for ${week}:`, error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch quality metric',
    });
  }
});

export default router;
