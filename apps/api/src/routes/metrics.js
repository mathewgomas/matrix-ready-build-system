import { logRequest } from "../lib/logRequest.js";
import express from "express";
import prisma from "../lib/prisma.js";

const router = express.Router();

// ✅ SUMMARY
router.get("/summary", async (req, res) => {
  const start = Date.now();
  const since = new Date(Date.now() - 86400000);

  try {
    const logs = await prisma.requestLog.findMany({
      where: { createdAt: { gte: since } },
    });

    const total = logs.length;

    if (total === 0) {
      await logRequest({
        model: "metrics",
        method: "GET",
        path: "/api/metrics/summary",
        status: 200,
        latencyMs: Date.now() - start,
      });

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

    await logRequest({
      model: "metrics",
      method: "GET",
      path: "/api/metrics/summary",
      status: 200,
      latencyMs: Date.now() - start,
    });

    res.json({
      total,
      tokens,
      avgMs,
      successRate: ((ok / total) * 100).toFixed(1),
    });

  } catch (err) {
    await logRequest({
      model: "metrics",
      method: "GET",
      path: "/api/metrics/summary",
      status: 500,
      latencyMs: Date.now() - start,
    });

    res.status(500).json({ error: "Failed summary" });
  }
});

// ✅ RECENT
router.get("/recent", async (req, res) => {
  const start = Date.now();

  try {
    const logs = await prisma.requestLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    await logRequest({
      model: "metrics",
      method: "GET",
      path: "/api/metrics/recent",
      status: 200,
      latencyMs: Date.now() - start,
    });

    res.json(logs);

  } catch {
    await logRequest({
      model: "metrics",
      method: "GET",
      path: "/api/metrics/recent",
      status: 500,
      latencyMs: Date.now() - start,
    });

    res.status(500).json({ error: "Failed recent" });
  }
});

// ✅ MODEL SHARE
router.get("/model-share", async (req, res) => {
  try {
    const rows = await prisma.requestLog.groupBy({
      by: ["model"],
      _count: { id: true },
    });

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed model share" });
  }
});

// ✅ TIMESERIES
router.get("/timeseries", async (req, res) => {
  const start = Date.now();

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

    await logRequest({
      model: "metrics",
      method: "GET",
      path: "/api/metrics/timeseries",
      status: 200,
      latencyMs: Date.now() - start,
    });

    res.json(data);

  } catch (err) {
    await logRequest({
      model: "metrics",
      method: "GET",
      path: "/api/metrics/timeseries",
      status: 500,
      latencyMs: Date.now() - start,
    });

    console.error(err);
    res.status(500).json({ error: "Failed timeseries" });
  }
});

export default router;
