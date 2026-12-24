const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Restaurant = require("../models/Restaurant");
const Menu = require("../models/Menu");
const { verifyToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "-"));
  }
});

const upload = multer({ storage });

const restaurantAuth = [verifyToken, authorizeRoles("restaurant")];

const parseCoord = (val) => {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

// ==============================
// Get Nearby Restaurants + Their Menu Items (public)
// ==============================
router.get("/nearby", async (req, res) => {
  try {
    const lat = parseCoord(req.query.lat);
    const lng = parseCoord(req.query.lng);
    const radiusKm = Math.max(0.5, Number(req.query.radiusKm) || 15);
    const q = (req.query.q || "").trim().toLowerCase();
    const city = (req.query.city || "").trim().toLowerCase();

    const allRestaurants = await Restaurant.find().sort({ createdAt: -1 }).lean();

    const matchesText = (r, term) => {
      if (!term) return true;
      const tokens = term.split(/[\s,]+/).filter((t) => t.length >= 2);
      const haystack = [
        r.name,
        r.cuisine,
        r.address,
        r.landmark,
        r.city,
        r.state,
        r.pincode
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (haystack.includes(term)) return true;
      return tokens.length > 0 && tokens.some((t) => haystack.includes(t));
    };

    let matched = [];

    if (lat !== null && lng !== null) {
      matched = allRestaurants
        .map((r) => {
          const rLat = parseCoord(r.latitude);
          const rLng = parseCoord(r.longitude);
          const distanceKm =
            rLat !== null && rLng !== null
              ? haversineKm(lat, lng, rLat, rLng)
              : null;
          return { ...r, distanceKm };
        })
        .filter((r) => {
          if (r.distanceKm !== null && r.distanceKm <= radiusKm) return true;
          // Fallback to text match if the restaurant doesn't have saved coordinates yet
          if (r.distanceKm === null && (city || q)) {
            return matchesText(r, city || q);
          }
          return false;
        })
        .sort((a, b) => {
          if (a.distanceKm === null && b.distanceKm === null) return 0;
          if (a.distanceKm === null) return 1;
          if (b.distanceKm === null) return -1;
          return a.distanceKm - b.distanceKm;
        });
    } else if (city || q) {
      matched = allRestaurants
        .filter((r) => matchesText(r, city || q))
        .map((r) => ({ ...r, distanceKm: null }));
    } else {
      matched = allRestaurants.map((r) => ({ ...r, distanceKm: null }));
    }

    const restaurantIds = matched.map((r) => r._id);
    const menuItems = restaurantIds.length
      ? await Menu.find({ restaurant: { $in: restaurantIds } })
          .sort({ createdAt: -1 })
          .lean()
      : [];

    const itemsByRestaurant = new Map();
    const restaurantMetaMap = new Map();

    for (const r of matched) {
      itemsByRestaurant.set(r._id.toString(), []);
      restaurantMetaMap.set(r._id.toString(), {
        _id: r._id,
        name: r.name,
        cuisine: r.cuisine || "",
        address: r.address || "",
        city: r.city || "",
        state: r.state || "",
        pincode: r.pincode || "",
        image: r.image || "",
        distanceKm: r.distanceKm
      });
    }

    const enrichedItems = menuItems.map((item) => {
      const restKey = item.restaurant.toString();
      if (itemsByRestaurant.has(restKey)) {
        itemsByRestaurant.get(restKey).push(item);
      }
      return {
        ...item,
        restaurant: restaurantMetaMap.get(restKey) || item.restaurant
      };
    });

    const restaurantsWithMenu = matched.map((r) => {
      const rItems = itemsByRestaurant.get(r._id.toString()) || [];
      return {
        ...r,
        menuItems: rItems,
        menuCount: rItems.length
      };
    });

    res.json({
      available: restaurantsWithMenu.length > 0,
      count: restaurantsWithMenu.length,
      radiusKm: lat !== null && lng !== null ? radiusKm : null,
      restaurants: restaurantsWithMenu,
      items: enrichedItems
    });
  } catch (error) {
    console.error("Error fetching nearby restaurants:", error);
    res.status(500).json({ message: "Failed to fetch nearby restaurants" });
  }
});

// ==============================
// Get Logged-in Owner's Restaurant Profile
// ==============================
router.get("/my-profile", restaurantAuth, async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant profile not found" });
    }
    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==============================
// Create Logged-in Owner's Restaurant Profile
// ==============================
router.post("/my-profile", restaurantAuth, upload.single("image"), async (req, res) => {
  try {
    const existing = await Restaurant.findOne({ owner: req.user.id });
    if (existing) {
      return res.status(400).json({
        message: "You already have a restaurant profile. Use update instead."
      });
    }

    const { name, email, phone, address, landmark, city, state, pincode, latitude, longitude, openingHours, cuisine } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: "Restaurant name and email are required" });
    }

    const newRestaurant = new Restaurant({
      owner: req.user.id,
      name: name.trim(),
      email: email.trim(),
      phone: phone || "",
      address: address || "",
      landmark: landmark || "",
      city: city || "",
      state: state || "",
      pincode: pincode || "",
      latitude: parseCoord(latitude),
      longitude: parseCoord(longitude),
      openingHours: openingHours || "",
      cuisine: cuisine || "",
      image: req.file ? `/uploads/${req.file.filename}` : ""
    });

    const savedRestaurant = await newRestaurant.save();
    res.status(201).json(savedRestaurant);
  } catch (error) {
    console.error("Error saving restaurant:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "A restaurant with this email already exists" });
    }
    res.status(500).json({ message: error.message || "Server error" });
  }
});

// ==============================
// Update Logged-in Owner's Restaurant Profile
// ==============================
router.put("/my-profile", restaurantAuth, upload.single("image"), async (req, res) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant profile not found" });
    }

    const { name, email, phone, address, landmark, city, state, pincode, latitude, longitude, openingHours, cuisine } = req.body;
    if (name !== undefined) restaurant.name = name.trim();
    if (email !== undefined) restaurant.email = email.trim();
    if (phone !== undefined) restaurant.phone = phone;
    if (address !== undefined) restaurant.address = address;
    if (landmark !== undefined) restaurant.landmark = landmark;
    if (city !== undefined) restaurant.city = city;
    if (state !== undefined) restaurant.state = state;
    if (pincode !== undefined) restaurant.pincode = pincode;
    if (latitude !== undefined) restaurant.latitude = parseCoord(latitude);
    if (longitude !== undefined) restaurant.longitude = parseCoord(longitude);
    if (openingHours !== undefined) restaurant.openingHours = openingHours;
    if (cuisine !== undefined) restaurant.cuisine = cuisine;
    if (req.file) {
      restaurant.image = `/uploads/${req.file.filename}`;
    }

    const updatedRestaurant = await restaurant.save();
    res.json(updatedRestaurant);
  } catch (error) {
    console.error("Error updating restaurant:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "A restaurant with this email already exists" });
    }
    res.status(500).json({ message: error.message || "Server error" });
  }
});

// ==============================
// Create Restaurant (authenticated, tied to logged-in owner)
// ==============================
router.post("/", restaurantAuth, upload.single("image"), async (req, res) => {
  try {
    const existing = await Restaurant.findOne({ owner: req.user.id });
    if (existing) {
      return res.status(400).json({
        message: "You already have a restaurant profile"
      });
    }

    const { name, email, phone, address, landmark, city, state, pincode, latitude, longitude, openingHours, cuisine } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: "Restaurant name and email are required" });
    }

    const newRestaurant = new Restaurant({
      owner: req.user.id,
      name: name.trim(),
      email: email.trim(),
      phone: phone || "",
      address: address || "",
      landmark: landmark || "",
      city: city || "",
      state: state || "",
      pincode: pincode || "",
      latitude: parseCoord(latitude),
      longitude: parseCoord(longitude),
      openingHours: openingHours || "",
      cuisine: cuisine || "",
      image: req.file ? `/uploads/${req.file.filename}` : ""
    });

    const savedRestaurant = await newRestaurant.save();
    res.status(201).json(savedRestaurant);
  } catch (error) {
    console.error("Error saving restaurant:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "A restaurant with this email already exists" });
    }
    res.status(500).json({ message: error.message || "Server error" });
  }
});

// ==============================
// Get All Restaurants (public)
// ==============================
router.get("/", async (req, res) => {
  try {
    const restaurants = await Restaurant.find().select("-__v");
    res.json(restaurants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==============================
// Get Restaurant Menu (public)
// ==============================
router.get("/:id/menu", async (req, res) => {
  try {
    const menuItems = await Menu.find({ restaurant: req.params.id });
    res.json(menuItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==============================
// Get Single Restaurant (public)
// ==============================
router.get("/:id", async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }
    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==============================
// Update Restaurant (owner or admin only)
// ==============================
router.put("/:id", verifyToken, upload.single("image"), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const isOwner = restaurant.owner && restaurant.owner.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to update this restaurant" });
    }

    const { name, email, phone, address, landmark, city, state, pincode, latitude, longitude, openingHours, cuisine } = req.body;
    if (name !== undefined) restaurant.name = name.trim();
    if (email !== undefined) restaurant.email = email.trim();
    if (phone !== undefined) restaurant.phone = phone;
    if (address !== undefined) restaurant.address = address;
    if (landmark !== undefined) restaurant.landmark = landmark;
    if (city !== undefined) restaurant.city = city;
    if (state !== undefined) restaurant.state = state;
    if (pincode !== undefined) restaurant.pincode = pincode;
    if (latitude !== undefined) restaurant.latitude = parseCoord(latitude);
    if (longitude !== undefined) restaurant.longitude = parseCoord(longitude);
    if (openingHours !== undefined) restaurant.openingHours = openingHours;
    if (cuisine !== undefined) restaurant.cuisine = cuisine;
    if (req.file) {
      restaurant.image = `/uploads/${req.file.filename}`;
    }

    const updatedRestaurant = await restaurant.save();
    res.json(updatedRestaurant);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "A restaurant with this email already exists" });
    }
    res.status(500).json({ message: error.message });
  }
});

// ==============================
// Delete Restaurant (owner or admin only)
// ==============================
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const isOwner = restaurant.owner && restaurant.owner.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to delete this restaurant" });
    }

    await Menu.deleteMany({ restaurant: restaurant._id });
    await Restaurant.findByIdAndDelete(req.params.id);
    res.json({ message: "Restaurant deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
