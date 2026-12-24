const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const bcrypt = require("bcryptjs");

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1️⃣ Check user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: "User not found" });
    }

    // 2️⃣ Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    let restaurantId = null;
    if (user.role === "restaurant") {
      const restaurant = await Restaurant.findOne({ owner: user._id }).select("_id");
      restaurantId = restaurant ? restaurant._id : null;
    }

    // 3️⃣ Create JWT (UPDATED)
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role   // 👈 make sure role exists in DB
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 4️⃣ Send response
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        restaurantId
      }
    });

  } catch (error) {
    res.status(500).json({ msg: "Server error" });
  }
};