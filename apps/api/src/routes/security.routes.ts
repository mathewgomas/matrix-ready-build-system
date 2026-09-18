import { Router } from 'express';
import { prisma } from '@repo/database';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const metrics = await prisma.securityMetricAggregation.findMany({
      orderBy: {
        bucketStartTime: 'desc',
      },
      take: 24,
    });

    return res.json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      error: 'Failed to load security metrics',
    });
  }
});

export default router;
