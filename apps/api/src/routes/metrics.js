import express from "express";
import prisma from "../lib/prisma.js";

const router = express.Router();

// ✅ SUMMARY
router.get("/summary", async (req, res) => {
  const since = new Date(Date.now() - 86400000);

  const logs = await prisma.requestLog.findMany({
    where: { createdAt: { gte: since } },
  });

  const total = logs.length;

  if (total === 0) {
    return res.json({
      total: 0,
      tokens: 0,
      avgMs: 0,
      successRate: "100.0",
    });
  }

  const tokens = logs.reduce(
    (s, l) => s + l.inputTok + l.outputTok,
    0
  );

  const avgMs = Math.round(
    logs.reduce((s, l) => s + l.latencyMs, 0) / total
  );

  const ok = logs.filter((l) => l.status < 400).length;

  res.json({
    total,
    tokens,
    avgMs,
    successRate: ((ok / total) * 100).toFixed(1),
  });
});

// ✅ RECENT
router.get("/recent", async (req, res) => {
  const logs = await prisma.requestLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  res.json(logs);
});

// ✅ MODEL SHARE
router.get("/model-share", async (req, res) => {
  const rows = await prisma.requestLog.groupBy({
    by: ["model"],
    _count: { id: true },
  });

  res.json(rows);
});

// ✅ TIMESERIES (FIXED)
router.get("/timeseries", async (req, res) => {
  try {
    const logs = await prisma.requestLog.findMany({
      orderBy: { createdAt: "asc" },
      take: 20,
    });

    const data = logs.map((log, index) => ({
  time: log.createdAt.toISOString().slice(11, 19),
  requests: index + 1,
  tokens: log.inputTok + log.outputTok,
  latency: log.latencyMs,
}));

    res.json(data);

  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Failed to fetch timeseries",
    });
  }
});

export default router;
