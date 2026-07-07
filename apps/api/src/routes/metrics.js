import express from "express";
import prisma from "../lib/prisma.js";
import { protect } from "../middleware/authMiddleware.js";
import { logRequest } from "../lib/logRequest.js";

const router = express.Router();

// SUMMARY
router.get(
  "/summary",
  protect,
  async (req, res) => {
    const start = Date.now();

    try {
      const days = Number(req.query.days || 1);

const since = new Date(
  Date.now() - days * 24 * 60 * 60 * 1000
);

      const logs = await prisma.requestLog.findMany({
        where: {
          createdAt: {
            gte: since,
          },
        },
      });

      const total = logs.length;

      const totalUsers = await prisma.user.count();

      const totalOrders = await prisma.payment.count();

      const revenueAgg = await prisma.payment.aggregate({
        _sum: {
          amount: true,
        },
      });

      const revenue = revenueAgg._sum.amount || 0;

      if (total === 0) {
        return res.json({
          success: true,
          data: {
            total: 0,
            tokens: 0,
            avgMs: 0,
            successRate: 0,
            users: totalUsers,
            orders: totalOrders,
            revenue,
          },
        });
      }

      const tokens = logs.reduce(
        (sum, log) => sum + log.inputTok + log.outputTok,
        0
      );

      const avgMs = Math.round(
        logs.reduce((sum, log) => sum + log.latencyMs, 0) / total
      );

      const ok = logs.filter((log) => log.status < 400).length;

      await logRequest({
        model: "metrics",
        method: "GET",
        path: "/api/metrics/summary",
        status: 200,
        latencyMs: Date.now() - start,
      });

      return res.json({
        success: true,
        data: {
          total,
          tokens,
          avgMs,
          successRate: ((ok / total) * 100).toFixed(1),
          users: totalUsers,
          orders: totalOrders,
          revenue,
        },
      });
    } catch (error) {
      console.error(error);

      await logRequest({
        model: "metrics",
        method: "GET",
        path: "/api/metrics/summary",
        status: 500,
        latencyMs: Date.now() - start,
      });

      return res.status(500).json({
        success: false,
        message: "Failed summary",
      });
    }
  }
);

// RECENT
router.get(
  "/recent",
  protect,
  async (req, res) => {
    const start = Date.now();

    try {
      const logs = await prisma.requestLog.findMany({
        orderBy: {
          createdAt: "desc",
        },
        take: 20,
      });

      await logRequest({
        model: "metrics",
        method: "GET",
        path: "/api/metrics/recent",
        status: 200,
        latencyMs: Date.now() - start,
      });

      return res.json({
        success: true,
        data: logs,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Failed recent",
      });
    }
  }
);

// MODEL SHARE
router.get(
  "/model-share",
  protect,
  async (req, res) => {
    try {
      const rows = await prisma.requestLog.groupBy({
        by: ["model"],
        _count: {
          id: true,
        },
      });

      return res.json({
        success: true,
        data: rows,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Failed model share",
      });
    }
  }
);

// TIMESERIES
router.get(
  "/timeseries",
  protect,
  async (req, res) => {
    const start = Date.now();

    try {
      const logs = await prisma.requestLog.findMany({
        orderBy: {
          createdAt: "asc",
        },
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

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Failed to load timeseries data",
      });
    }
  }
);

export default router;
