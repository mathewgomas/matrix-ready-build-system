import express from "express";
import prisma from "../lib/prisma.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * GET /api/export/csv
 */
router.get("/csv", protect, async (req, res) => {
  try {
    const users = await prisma.user.count();

    const orders = await prisma.payment.count();

    const revenueAgg = await prisma.payment.aggregate({
      _sum: {
        amount: true,
      },
    });

    const revenue = revenueAgg._sum.amount || 0;

    const csv = [
      "Users,Orders,Revenue",
      `${users},${orders},${revenue}`,
    ].join("\n");

    res.header("Content-Type", "text/csv");
    res.attachment("metrics.csv");

    return res.send(csv);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "CSV export failed",
    });
  }
});

/**
 * GET /api/export/excel
 */
router.get("/excel", protect, async (req, res) => {
  return res.status(501).json({
    success: false,
    message: "Excel export not implemented yet",
  });
});

/**
 * GET /api/export/pdf
 */
router.get("/pdf", protect, async (req, res) => {
  return res.status(501).json({
    success: false,
    message: "PDF export not implemented yet",
  });
});

export default router;
