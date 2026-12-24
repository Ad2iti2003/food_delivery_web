const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Menu = require("../models/Menu");
const Restaurant = require("../models/Restaurant");
const { verifyToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const VALID_STATUSES = [
  "Pending",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled"
];

// Place new order (splits automatically per restaurant so each restaurant only gets its own order)
router.post("/", verifyToken, async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "No items in order" });
    }
    if (!deliveryAddress || !deliveryAddress.trim()) {
      return res.status(400).json({ message: "Delivery address is required" });
    }

    // Group items by authoritative restaurant ID from Menu collection
    const groupedByRestaurant = new Map();

    for (const rawItem of items) {
      if (!rawItem.menuItem || !mongoose.Types.ObjectId.isValid(rawItem.menuItem)) {
        return res.status(400).json({ message: "Invalid menu item in order" });
      }

      const dbItem = await Menu.findById(rawItem.menuItem);
      if (!dbItem) {
        return res.status(404).json({
          message: `Menu item not found: ${rawItem.name || rawItem.menuItem}`
        });
      }

      const quantity = Math.max(1, Number(rawItem.quantity) || 1);
      const restId = dbItem.restaurant ? dbItem.restaurant.toString() : "unassigned";

      if (!groupedByRestaurant.has(restId)) {
        groupedByRestaurant.set(restId, []);
      }

      groupedByRestaurant.get(restId).push({
        menuItem: dbItem._id,
        restaurant: dbItem.restaurant || null,
        name: dbItem.name,
        price: Number(dbItem.price),
        quantity,
        image: dbItem.image || rawItem.image || ""
      });
    }

    const savedOrders = [];
    for (const [restKey, restItems] of groupedByRestaurant.entries()) {
      const restTotal = restItems.reduce(
        (sum, i) => sum + i.price * i.quantity,
        0
      );

      const allowedMethods = ["Cash on Delivery", "UPI QR", "Online"];
      const order = new Order({
        user: req.user.id,
        restaurant: restKey === "unassigned" ? null : restKey,
        items: restItems,
        totalPrice: restTotal,
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod: allowedMethods.includes(paymentMethod)
          ? paymentMethod
          : "Cash on Delivery"
      });

      const saved = await order.save();
      savedOrders.push(saved);
    }

    const orderIds = savedOrders.map((o) => o._id);
    res.status(201).json({
      ...savedOrders[0].toObject(),
      orders: savedOrders,
      orderIds
    });
  } catch (error) {
    console.error("Order error:", error.message);
    res.status(500).json({ message: error.message });
  }
});

// Get orders for logged-in customer
router.get("/my-orders", verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate("restaurant", "name address landmark city state pincode phone image")
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Error fetching orders" });
  }
});

// Get orders strictly for the logged-in restaurant owner
router.get(
  "/restaurant-orders",
  verifyToken,
  authorizeRoles("restaurant"),
  async (req, res) => {
    try {
      const restaurant = await Restaurant.findOne({ owner: req.user.id });
      if (!restaurant) {
        return res.status(404).json({
          message: "Restaurant profile not found. Please complete your restaurant profile first."
        });
      }

      const orders = await Order.find({
        $or: [
          { restaurant: restaurant._id },
          { "items.restaurant": restaurant._id }
        ]
      })
        .populate("user", "name email phone")
        .populate("restaurant", "name address city pincode")
        .sort({ createdAt: -1 });

      // Ensure only this restaurant's items are returned if a legacy mixed order ever existed
      const scopedOrders = orders.map((order) => {
        const obj = order.toObject();
        if (!obj.restaurant) {
          obj.items = obj.items.filter(
            (i) => i.restaurant && i.restaurant.toString() === restaurant._id.toString()
          );
          obj.totalPrice = obj.items.reduce(
            (sum, i) => sum + Number(i.price) * Number(i.quantity),
            0
          );
        }
        return obj;
      });

      res.json(scopedOrders);
    } catch (error) {
      console.error("Error fetching restaurant orders:", error.message);
      res.status(500).json({ message: "Error fetching restaurant orders" });
    }
  }
);

// Get all orders (admin only)
router.get(
  "/all",
  verifyToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const orders = await Order.find()
        .populate("user", "name email")
        .populate("restaurant", "name address city")
        .sort({ createdAt: -1 });
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Error fetching orders" });
    }
  }
);

// Update order status (owning restaurant or admin only)
router.put(
  "/:id/status",
  verifyToken,
  authorizeRoles("restaurant", "admin"),
  async (req, res) => {
    try {
      const { status } = req.body;
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid order status" });
      }

      const order = await Order.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      if (req.user.role === "restaurant") {
        const restaurant = await Restaurant.findOne({ owner: req.user.id });
        if (!restaurant) {
          return res.status(404).json({ message: "Restaurant profile not found" });
        }

        const isOwnerOrder =
          order.restaurant &&
          order.restaurant.toString() === restaurant._id.toString();

        if (!isOwnerOrder) {
          return res.status(403).json({
            message: "Not authorized to update another restaurant's order"
          });
        }
      }

      order.status = status;
      const updated = await order.save();
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Error updating status" });
    }
  }
);

module.exports = router;
