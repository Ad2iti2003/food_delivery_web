const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { verifyToken } = require("../middleware/authMiddleware");

const SECRET = process.env.JWT_SECRET;

// Helper to normalize primary address + fallback string
const syncPrimaryAddress = (user) => {
  if (!Array.isArray(user.addresses)) {
    user.addresses = [];
  }
  if (user.addresses.length === 0) {
    return;
  }
  const primaryIdx = user.addresses.findIndex((a) => a.isPrimary);
  const activeIdx = primaryIdx >= 0 ? primaryIdx : 0;
  user.addresses.forEach((a, idx) => {
    a.isPrimary = idx === activeIdx;
  });
  user.address = user.addresses[activeIdx].fullAddress || "";
};

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || "",
  address: user.address || "",
  addresses: user.addresses || [],
  paymentMethods: user.paymentMethods || []
});

// ================= REGISTER =================
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ msg: "All fields are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ msg: "User already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const safeRole = role === "restaurant" ? "restaurant" : "user";

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role:     safeRole,
      phone:    phone   || "",
      address:  address || "",
      addresses: address && safeRole !== "restaurant"
        ? [{ fullAddress: address, isPrimary: true }]
        : []
    });

    await user.save();

    res.status(201).json({
      msg: "User registered successfully",
      user: {
        id:      user._id,
        name:    user.name,
        email:   user.email,
        role:    user.role,
        phone:   user.phone,
        address: user.address,
        addresses: user.addresses
      }
    });

  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// ================= LOGIN =================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: "Invalid email" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: "Invalid password" });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      user: formatUser(user)
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= GET LOGGED-IN USER PROFILE =================
router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    // Backfill addresses array in response if legacy string address exists
    const formatted = formatUser(user);
    if (formatted.addresses.length === 0 && formatted.address.trim()) {
      user.addresses.push({ fullAddress: formatted.address.trim(), isPrimary: true });
      await user.save();
      return res.json(formatUser(user));
    }

    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// ================= ADD ADDRESS =================
router.post("/addresses", verifyToken, async (req, res) => {
  try {
    const { fullAddress, setAsDefault } = req.body;
    if (!fullAddress || !fullAddress.trim()) {
      return res.status(400).json({ message: "Address is required" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const trimmed = fullAddress.trim();
    const shouldBeDefault = setAsDefault === true || user.addresses.length === 0;

    if (shouldBeDefault) {
      user.addresses.forEach((a) => {
        a.isPrimary = false;
      });
    }

    user.addresses.push({
      fullAddress: trimmed,
      isPrimary: shouldBeDefault
    });

    syncPrimaryAddress(user);
    await user.save();

    const added = user.addresses[user.addresses.length - 1];
    res.status(201).json({
      message: shouldBeDefault
        ? "Address added and set as default"
        : "Address added successfully",
      addedAddress: added,
      addresses: user.addresses,
      address: user.address
    });
  } catch (err) {
    console.error("Add address error:", err);
    res.status(500).json({ message: "Failed to add address" });
  }
});

// ================= SET DEFAULT ADDRESS =================
router.put("/addresses/:addressId/default", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const target = user.addresses.id(req.params.addressId);
    if (!target) {
      return res.status(404).json({ message: "Address not found" });
    }

    user.addresses.forEach((a) => {
      a.isPrimary = a._id.toString() === req.params.addressId;
    });
    user.address = target.fullAddress || "";
    await user.save();

    res.json({
      message: "Default address updated",
      addresses: user.addresses,
      address: user.address
    });
  } catch (err) {
    console.error("Set default address error:", err);
    res.status(500).json({ message: "Failed to set default address" });
  }
});

// ================= DELETE ADDRESS =================
router.delete("/addresses/:addressId", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.addresses = user.addresses.filter(
      (a) => a._id.toString() !== req.params.addressId
    );
    if (user.addresses.length > 0) {
      syncPrimaryAddress(user);
    } else {
      user.address = "";
    }
    await user.save();

    res.json({
      message: "Address deleted",
      addresses: user.addresses,
      address: user.address
    });
  } catch (err) {
    console.error("Delete address error:", err);
    res.status(500).json({ message: "Failed to delete address" });
  }
});

// ================= UPDATE USER PROFILE =================
router.put("/update/:id", verifyToken, async (req, res) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update this profile" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, email, phone, address, addresses } = req.body;
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (phone !== undefined) user.phone = phone;

    if (Array.isArray(addresses)) {
      user.addresses = addresses
        .filter((a) => a && typeof a.fullAddress === "string" && a.fullAddress.trim())
        .map((a) => ({
          fullAddress: a.fullAddress.trim(),
          isPrimary: Boolean(a.isPrimary)
        }));
      if (user.addresses.length > 0) {
        syncPrimaryAddress(user);
      } else {
        user.address = "";
      }
    } else if (address !== undefined) {
      user.address = address;
      if (address.trim()) {
        if (user.addresses.length === 0) {
          user.addresses.push({ fullAddress: address.trim(), isPrimary: true });
        } else {
          const primaryIdx = user.addresses.findIndex((a) => a.isPrimary);
          if (primaryIdx >= 0) {
            user.addresses[primaryIdx].fullAddress = address.trim();
          } else {
            user.addresses[0].fullAddress = address.trim();
            user.addresses[0].isPrimary = true;
          }
        }
      }
    }

    await user.save();
    res.json(formatUser(user));
  } catch (err) {
    console.error("Update user error:", err);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// ================= GET USER PROFILE BY ID =================
router.get("/:id", verifyToken, async (req, res) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    res.json(formatUser(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
