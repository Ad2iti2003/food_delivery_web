const express = require("express");
const router = express.Router();
const QRCode = require("qrcode");
const Order = require("../models/Order");
const User = require("../models/User");
const { verifyToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const DEFAULT_UPI_ID = "foodwagon@upi";
const DEFAULT_MERCHANT_NAME = "FoodWagon";
const QR_EXPIRY_MINUTES = 10;

const getUpiConfig = () => {
  const envUpi = (process.env.UPI_ID || "").trim();
  const envName = (process.env.UPI_MERCHANT_NAME || "").trim();
  const hasCustomUpi = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(envUpi);

  const upiId = hasCustomUpi ? envUpi : DEFAULT_UPI_ID;
  const merchantName = envName || DEFAULT_MERCHANT_NAME;

  return {
    provider: "upi",
    upiId,
    merchantName,
    configured: true,
    usingDefaultUpi: !hasCustomUpi
  };
};

const buildUpiUri = ({ upiId, merchantName, amount, transactionRef, note }) => {
  const params = new URLSearchParams({
    pa: upiId,
    pn: merchantName,
    am: Number(amount).toFixed(2),
    cu: "INR",
    tr: transactionRef,
    tn: note
  });
  return `upi://pay?${params.toString()}`;
};

// Public UPI payment configuration
router.get("/config", (req, res) => {
  res.json(getUpiConfig());
});

// Create dynamic UPI QR code using authoritative server-side amount
router.post("/upi/create-qr", verifyToken, async (req, res) => {
  try {
    const { orderIds, orderId, purpose } = req.body;
    const { upiId, merchantName, usingDefaultUpi } = getUpiConfig();

    const targetIds =
      Array.isArray(orderIds) && orderIds.length > 0
        ? orderIds
        : orderId
        ? [orderId]
        : [];

    let amountInRupees = 0;
    let note = "FoodWagon Order Payment";

    if (purpose === "verify") {
      amountInRupees = 1;
      note = "FoodWagon UPI Verification";
    } else if (targetIds.length > 0) {
      const orders = await Order.find({
        _id: { $in: targetIds },
        user: req.user.id
      });

      if (orders.length === 0) {
        return res.status(404).json({ message: "No matching orders found" });
      }

      amountInRupees = orders.reduce(
        (sum, order) => sum + Number(order.totalPrice || 0),
        0
      );
      const shortIds = orders.map((o) => o._id.toString().slice(-6).toUpperCase()).join("-");
      note = `FoodWagon Order ${shortIds}`.slice(0, 50);
    } else {
      return res.status(400).json({ message: "orderIds or purpose='verify' is required" });
    }

    if (!Number.isFinite(amountInRupees) || amountInRupees < 1) {
      return res.status(400).json({ message: "Payment amount must be at least ₹1" });
    }

    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    const transactionRef = `FW${Date.now()}${rand}`;
    const upiUri = buildUpiUri({
      upiId,
      merchantName,
      amount: amountInRupees,
      transactionRef,
      note
    });

    const qrCodeDataUrl = await QRCode.toDataURL(upiUri, {
      width: 300,
      margin: 2,
      color: {
        dark: "#1a1a1a",
        light: "#ffffff"
      }
    });

    if (targetIds.length > 0) {
      await Order.updateMany(
        { _id: { $in: targetIds }, user: req.user.id },
        {
          upiTxnRef: transactionRef,
          paymentMethod: "UPI QR",
          paymentStatus: "Pending"
        }
      );
    }

    const expiresAt = new Date(Date.now() + QR_EXPIRY_MINUTES * 60 * 1000).toISOString();

    res.json({
      transactionRef,
      amount: Number(amountInRupees.toFixed(2)),
      currency: "INR",
      upiId,
      merchantName,
      note,
      upiUri,
      qrCodeDataUrl,
      usingDefaultUpi,
      expiresAt
    });
  } catch (error) {
    console.error("Create UPI QR error:", error.message);
    res.status(500).json({ message: "Failed to generate dynamic UPI QR code" });
  }
});

// Customer confirms payment by submitting UTR / UPI Reference Number
router.post("/upi/confirm", verifyToken, async (req, res) => {
  try {
    const { orderIds, orderId, transactionRef, utr, purpose } = req.body;
    const cleanUtr = (utr || "").trim();

    if (!transactionRef) {
      return res.status(400).json({ message: "Transaction reference is required" });
    }

    if (!/^[A-Za-z0-9]{8,22}$/.test(cleanUtr)) {
      return res.status(400).json({
        message: "Please enter a valid 8–22 character UTR / UPI reference number."
      });
    }

    if (purpose === "verify") {
      return res.json({
        success: true,
        paymentStatus: "Awaiting Verification",
        transactionRef,
        utr: cleanUtr,
        message: "UPI reference submitted successfully."
      });
    }

    const targetIds =
      Array.isArray(orderIds) && orderIds.length > 0
        ? orderIds
        : orderId
        ? [orderId]
        : [];

    if (targetIds.length === 0) {
      return res.status(400).json({ message: "Order IDs are required" });
    }

    const updateResult = await Order.updateMany(
      {
        _id: { $in: targetIds },
        user: req.user.id,
        upiTxnRef: transactionRef
      },
      {
        paymentStatus: "Awaiting Verification",
        upiUtr: cleanUtr,
        paymentId: cleanUtr
      }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({
        message: "Matching pending UPI order not found for this transaction reference."
      });
    }

    res.json({
      success: true,
      paymentStatus: "Awaiting Verification",
      transactionRef,
      utr: cleanUtr,
      message: "Payment reference submitted! Your order is awaiting verification."
    });
  } catch (error) {
    console.error("UPI confirm error:", error.message);
    res.status(500).json({ message: "Failed to confirm UPI payment" });
  }
});

// Mark pending UPI orders as Failed when user cancels checkout
router.post("/upi/cancel", verifyToken, async (req, res) => {
  try {
    const { orderIds, orderId } = req.body;
    const targetIds =
      Array.isArray(orderIds) && orderIds.length > 0
        ? orderIds
        : orderId
        ? [orderId]
        : [];

    if (targetIds.length > 0) {
      await Order.updateMany(
        {
          _id: { $in: targetIds },
          user: req.user.id,
          paymentStatus: "Pending"
        },
        { paymentStatus: "Failed" }
      );
    }

    res.json({ success: true, message: "UPI payment cancelled" });
  } catch (error) {
    console.error("UPI cancel error:", error.message);
    res.status(500).json({ message: "Could not cancel UPI payment" });
  }
});

// Admin verifies or rejects a submitted UPI payment
router.put(
  "/upi/verify-status/:orderId",
  verifyToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { paymentStatus } = req.body;
      if (!["Paid", "Failed"].includes(paymentStatus)) {
        return res.status(400).json({ message: "paymentStatus must be 'Paid' or 'Failed'" });
      }

      const order = await Order.findByIdAndUpdate(
        req.params.orderId,
        { paymentStatus },
        { new: true }
      );
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      res.json({ success: true, order });
    } catch (error) {
      res.status(500).json({ message: "Failed to update payment status" });
    }
  }
);

// Get saved payment methods for logged-in user
router.get("/methods", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("paymentMethods");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ paymentMethods: user.paymentMethods || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Save payment method to user profile
router.post("/save-method", verifyToken, async (req, res) => {
  try {
    const { type, last4, upiId, cardHolder } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (type !== "card" && type !== "upi") {
      return res.status(400).json({ message: "Invalid payment method type" });
    }

    if (type === "upi") {
      if (!upiId || !upiId.includes("@")) {
        return res.status(400).json({ message: "Valid UPI ID is required" });
      }
      const exists = user.paymentMethods.find((m) => m.upiId === upiId.trim());
      if (exists) {
        return res.status(400).json({ message: "UPI ID already saved" });
      }
    }

    if (type === "card") {
      if (!last4 || String(last4).length !== 4) {
        return res.status(400).json({ message: "Valid card last 4 digits required" });
      }
      const exists = user.paymentMethods.find((m) => m.last4 === String(last4));
      if (exists) {
        return res.status(400).json({ message: "Card already saved" });
      }
    }

    const isPrimary = user.paymentMethods.length === 0;
    user.paymentMethods.push({
      type,
      last4: type === "card" ? String(last4) : "",
      upiId: type === "upi" ? upiId.trim() : "",
      cardHolder: type === "card" ? (cardHolder || "").trim() : "",
      isPrimary
    });
    await user.save();

    res.status(201).json({
      message: "Payment method saved",
      paymentMethods: user.paymentMethods
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Set primary payment method
router.put("/set-primary/:methodId", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const target = user.paymentMethods.id(req.params.methodId);
    if (!target) {
      return res.status(404).json({ message: "Payment method not found" });
    }

    user.paymentMethods.forEach((m) => {
      m.isPrimary = m._id.toString() === req.params.methodId;
    });
    await user.save();

    res.json({
      message: "Primary payment method updated",
      paymentMethods: user.paymentMethods
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete payment method
router.delete("/delete-method/:methodId", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.paymentMethods = user.paymentMethods.filter(
      (m) => m._id.toString() !== req.params.methodId
    );
    if (
      user.paymentMethods.length > 0 &&
      !user.paymentMethods.some((m) => m.isPrimary)
    ) {
      user.paymentMethods[0].isPrimary = true;
    }
    await user.save();

    res.json({
      message: "Payment method removed",
      paymentMethods: user.paymentMethods
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
