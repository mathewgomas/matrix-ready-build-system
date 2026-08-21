import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// Ingest or update a weekly quality metric
router.post('/ingest', protect, async (req, res) => {
  try {
    const {
      week,
      buildPass,
      lintPass,
      e2ePass,
      coverage = null,
      commits = 0,
      testStatus = null,
      buildStatus = null,
    } = req.body;

    if (!week) {
      return res
        .status(400)
        .json({ success: false, message: 'Week identifier (e.g. 2026-W34) is required' });
    }

    const metric = await prisma.qualityMetric.upsert({
      where: { week },
      update: {
        buildPass: Boolean(buildPass),
        lintPass: Boolean(lintPass),
        e2ePass: Boolean(e2ePass),
        coverage: coverage !== null ? Number(coverage) : null,
        commits: commits !== null ? Number(commits) : 0,
        testStatus,
        buildStatus,
      },
      create: {
        week,
        buildPass: Boolean(buildPass),
        lintPass: Boolean(lintPass),
        e2ePass: Boolean(e2ePass),
        coverage: coverage !== null ? Number(coverage) : null,
        commits: commits !== null ? Number(commits) : 0,
        testStatus,
        buildStatus,
      },
    });

    return res.status(200).json({ success: true, data: metric });
  } catch (error) {
    console.error('Error ingesting weekly quality metric:', error);
    return res.status(500).json({ success: false, message: 'Failed to record metric' });
  }
});

// Quality KPI Summary
router.get('/kpis', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 8; // Defaults to last 8 weeks

    const metrics = await prisma.qualityMetric.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
    });

    if (metrics.length === 0) {
      return res.json({
        success: true,
        data: {
          totalWeeks: 0,
          buildSuccessRate: 100,
          lintSuccessRate: 100,
          e2eSuccessRate: 100,
          avgCoverage: 0,
          totalCommits: 0,
          latest: null,
        },
      });
    }

    const totalWeeks = metrics.length;
    const buildPassCount = metrics.filter((m) => m.buildPass).length;
    const lintPassCount = metrics.filter((m) => m.lintPass).length;
    const e2ePassCount = metrics.filter((m) => m.e2ePass).length;

    const validCoverages = metrics.filter((m) => m.coverage !== null);
    const avgCoverage =
      validCoverages.length > 0
        ? Number(
            (
              validCoverages.reduce((acc, curr) => acc + (curr.coverage || 0), 0) /
              validCoverages.length
            ).toFixed(2)
          )
        : null;

    const totalCommits = metrics.reduce((acc, curr) => acc + (curr.commits || 0), 0);

    const kpis = {
      totalWeeks,
      buildSuccessRate: Number(((buildPassCount / totalWeeks) * 100).toFixed(1)),
      lintSuccessRate: Number(((lintPassCount / totalWeeks) * 100).toFixed(1)),
      e2eSuccessRate: Number(((e2ePassCount / totalWeeks) * 100).toFixed(1)),
      avgCoverage,
      totalCommits,
      latest: metrics[0],
    };

    return res.json({ success: true, data: kpis });
  } catch (error) {
    console.error('Error fetching quality KPIs:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch KPIs' });
  }
});

// Timeseries / History for Dashboard Charts
router.get('/timeseries', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 12; // Defaults to last 12 weeks

    const metrics = await prisma.qualityMetric.findMany({
      take: limit,
      orderBy: { createdAt: 'asc' },
    });

    const formattedData = metrics.map((m) => ({
      week: m.week,
      buildPass: m.buildPass ? 1 : 0,
      lintPass: m.lintPass ? 1 : 0,
      e2ePass: m.e2ePass ? 1 : 0,
      coverage: m.coverage,
      commits: m.commits || 0,
      testStatus: m.testStatus,
      buildStatus: m.buildStatus,
    }));

    return res.json({ success: true, data: formattedData });
  } catch (error) {
    console.error('Error fetching quality history:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch history' });
  }
});

export default router;
