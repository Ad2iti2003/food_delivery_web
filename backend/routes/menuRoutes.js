const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Menu = require("../models/Menu");
const Restaurant = require("../models/Restaurant");
const { verifyToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Image storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(
      null,
      Date.now() + "-" + file.originalname.replace(/\s+/g, "-")
    );
  }
});

const upload = multer({ storage });

const restaurantAuth = [verifyToken, authorizeRoles("restaurant")];

const parseBoolean = (value, fallback = true) => {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
};

// GET all menu items (public)
router.get("/", async (req, res) => {
  try {
    const menuItems = await Menu.find()
      .populate("restaurant", "name cuisine image")
      .sort({ createdAt: -1 });
    res.status(200).json(menuItems);
  } catch (error) {
    console.error("Error fetching all menu items:", error);
    res.status(500).json({ message: "Failed to fetch menu items" });
  }
});

// GET menu items for the logged-in restaurant owner
router.get("/my-menu", restaurantAuth, async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant profile not found. Please complete your restaurant profile first."
      });
    }

    const menuItems = await Menu.find({ restaurant: restaurant._id }).sort({ createdAt: -1 });
    res.status(200).json(menuItems);
  } catch (error) {
    console.error("Error fetching restaurant menu:", error);
    res.status(500).json({ message: "Failed to fetch menu items" });
  }
});

// GET menu items for a specific restaurant (public)
router.get("/restaurant/:restaurantId/menu", async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const menuItems = await Menu.find({ restaurant: restaurantId }).sort({ createdAt: -1 });
    res.status(200).json(menuItems);
  } catch (error) {
    console.error("Error fetching menu:", error);
    res.status(500).json({
      message: "Failed to fetch menu items"
    });
  }
});

// ADD menu item (owner-scoped — always attached to logged-in owner's restaurant)
router.post("/", restaurantAuth, upload.single("image"), async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant profile not found. Please complete your restaurant profile first."
      });
    }

    const { name, price, category, description, isVeg } = req.body;

    if (!name || price === undefined || price === "") {
      return res.status(400).json({
        message: "Name and price are required"
      });
    }

    const menuItem = new Menu({
      name: name.trim(),
      price: Number(price),
      category: category || "Starters",
      description: description || "",
      isVeg: parseBoolean(isVeg, true),
      restaurant: restaurant._id,
      image: req.file ? `/uploads/${req.file.filename}` : ""
    });

    const savedItem = await menuItem.save();
    res.status(201).json(savedItem);
  } catch (error) {
    console.error("Error adding menu item:", error);
    res.status(500).json({
      message: "Failed to add menu item",
      error: error.message
    });
  }
});

// UPDATE menu item (owner-scoped — only the owning restaurant can edit its own dish)
router.put("/:id", restaurantAuth, upload.single("image"), async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant profile not found"
      });
    }

    const menuItem = await Menu.findById(req.params.id);
    if (!menuItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    if (menuItem.restaurant.toString() !== restaurant._id.toString()) {
      return res.status(403).json({
        message: "Not authorized to update another restaurant's menu item"
      });
    }

    const { name, price, category, description, isVeg } = req.body;
    if (name !== undefined) menuItem.name = name.trim();
    if (price !== undefined && price !== "") menuItem.price = Number(price);
    if (category !== undefined) menuItem.category = category;
    if (description !== undefined) menuItem.description = description;
    if (isVeg !== undefined) menuItem.isVeg = parseBoolean(isVeg, menuItem.isVeg);
    if (req.file) {
      menuItem.image = `/uploads/${req.file.filename}`;
    }

    const updatedItem = await menuItem.save();
    res.status(200).json(updatedItem);
  } catch (error) {
    console.error("Error updating menu item:", error);
    res.status(500).json({
      message: "Failed to update menu item",
      error: error.message
    });
  }
});

// DELETE menu item (owner-scoped — only the owning restaurant can delete its own dish)
router.delete("/:id", restaurantAuth, async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant profile not found"
      });
    }

    const menuItem = await Menu.findById(req.params.id);
    if (!menuItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    if (menuItem.restaurant.toString() !== restaurant._id.toString()) {
      return res.status(403).json({
        message: "Not authorized to delete another restaurant's menu item"
      });
    }

    await Menu.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "Menu item deleted successfully" });
  } catch (error) {
    console.error("Error deleting menu item:", error);
    res.status(500).json({
      message: "Failed to delete menu item",
      error: error.message
    });
  }
});

module.exports = router;
