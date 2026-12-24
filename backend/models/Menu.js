const mongoose = require("mongoose");

const menuSchema = new mongoose.Schema({
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Restaurant",
    required: true
  },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, default: "Starters" },
  isVeg: { type: Boolean, default: true },
  description: { type: String },
  image: { type: String }
}, { timestamps: true });

module.exports = mongoose.model("Menu", menuSchema);