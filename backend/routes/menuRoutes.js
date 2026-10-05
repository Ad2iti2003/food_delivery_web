const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const Menu = require("../models/Menu");

// Image storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },

  filename: (req, file, cb) => {
    cb(
      null,
      Date.now() + "-" + file.originalname.replace(/\s+/g, "-")
    );
  }
});

const upload = multer({ storage });

// GET menu items for a restaurant
router.get("/restaurant/:restaurantId/menu", async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const menuItems = await Menu.find({
      restaurant: restaurantId
    });

    res.status(200).json(menuItems);
  } catch (error) {
    console.error("Error fetching menu:", error);
    res.status(500).json({
      message: "Failed to fetch menu items"
    });
  }
});

// ADD menu item
router.post("/", upload.single("image"), async (req, res) => {
  try {
    const {
      name,
      price,
      description,
      restaurant
    } = req.body;

    if (!name || !price || !restaurant) {
      return res.status(400).json({
        message: "Name, price and restaurant are required"
      });
    }

    const menuItem = new Menu({
      name,
      price,
      description,
      restaurant,
      image: req.file
        ? `/uploads/${req.file.filename}`
        : ""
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

module.exports = router;