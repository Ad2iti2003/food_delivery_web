const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");

const SECRET = process.env.JWT_SECRET || "mysecretkey";


// ================= REGISTER =================
router.post("/register", async (req, res) => {
  try {

    const { name, email, password, role, phone, address, landmark, city, state, pincode, latitude, longitude, cuisine } = req.body;

    const existingUser = await User.findOne({ email });

    if(existingUser){
      return res.status(400).json({ msg: "User already exists" });
    }

    const safeRole = role === "restaurant" ? "restaurant" : "user";

    // Keep restaurant store address separate from customer delivery address
    const trimmedUserAddress = safeRole === "restaurant" ? "" : (address || "").trim();
    const user = new User({
      name,
      email,
      password,   // plain password (model will hash it)
      role: safeRole,
      phone,
      address: trimmedUserAddress,
      addresses: trimmedUserAddress
        ? [{ fullAddress: trimmedUserAddress, isPrimary: true }]
        : []
    });

    await user.save();

    let restaurantId = null;
    if (safeRole === "restaurant") {
      const latNum = latitude !== undefined && latitude !== "" ? Number(latitude) : null;
      const lngNum = longitude !== undefined && longitude !== "" ? Number(longitude) : null;
      const restaurant = new Restaurant({
        name: name.trim(),
        owner: user._id,
        email: email.trim(),
        phone: phone || "",
        address: address || "",
        landmark: landmark || "",
        city: city || "",
        state: state || "",
        pincode: pincode || "",
        latitude: Number.isFinite(latNum) ? latNum : null,
        longitude: Number.isFinite(lngNum) ? lngNum : null,
        cuisine: cuisine || ""
      });
      await restaurant.save();
      restaurantId = restaurant._id;
    }

    res.status(201).json({
      msg: "User registered successfully",
      restaurantId
    });

  } catch (err) {
    console.error(err);
    if (err.code === 11000) {
      return res.status(400).json({ msg: "An account or restaurant with this email already exists" });
    }
    res.status(500).json({ msg: "Server error" });
  }
});

// ================= LOGIN =================
router.post("/login", async (req, res) => {
  try {

    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ msg: "Invalid email" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid password" });
    }

    let restaurantId = null;
    if (user.role === "restaurant") {
      const restaurant = await Restaurant.findOne({ owner: user._id }).select("_id");
      restaurantId = restaurant ? restaurant._id : null;
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: {
        _id:          user._id,
        name:         user.name,
        email:        user.email,
        role:         user.role,
        phone:        user.phone     || "",
        address:      user.address   || "",
        addresses:    user.addresses || [],
        restaurantId
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;