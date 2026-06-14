import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import prisma from "../lib/prisma.js";

const router = express.Router();

// ✅ Initialize Razorpay
let razorpay;

if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  console.log("✅ Razorpay initialized");
} else {
  console.warn("⚠️ Razorpay not configured");
}

// ✅ Create Order
router.post("/create-order", async (req, res) => {
  if (!razorpay) {
    return res.status(500).json({
      error: "Payment service not configured",
    });
  }

  try {
    const { amount } = req.body;

    if (!amount || amount < 100) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    });

    res.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Order creation failed" });
  }
});

// ✅ Verify Payment
router.post("/verify-payment", async (req, res) => {

  // ✅ Prevent crash if env missing
  if (!process.env.RAZORPAY_KEY_SECRET) {
    return res.status(500).json({
      error: "Payment verification not configured",
    });
  }

  try {
    const frontendUrl =
      process.env.FRONTEND_URL || "http://localhost:3000";

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: "Invalid signature",
        redirect: `${frontendUrl}/pricing`,
      });
    }
// ✅ TEMP: Replace with logged-in user later
const email = "test@mail.com";

// ✅ Upgrade user to PRO

await prisma.user.updateMany({
      where: { email },
      data: { plan: "PRO" },
    });

    res.json({
      success: true,
      redirect: `${frontendUrl}/dashboard`,
    });

  } catch (err) {
    console.error("Verification error:", err);

    res.status(500).json({
      success: false,
      error: "Verification failed",
    });
  }
});

export default router;
