const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Restaurant",
    default: null
  },
  items: [
    {
      menuItem:   { type: mongoose.Schema.Types.ObjectId, ref: "Menu" },
      restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", default: null },
      name:       { type: String },
      price:      { type: Number },
      quantity:   { type: Number },
      image:      { type: String }
    }
  ],
  totalPrice:      { type: Number, required: true },
  status:          {
    type: String,
    enum: ["Pending", "Preparing", "Out for Delivery", "Delivered", "Cancelled"],
    default: "Pending"
  },
  deliveryAddress: { type: String, required: true },
  paymentMethod:   {
    type: String,
    enum: ["Cash on Delivery", "UPI QR", "Online"],
    default: "Cash on Delivery"
  },
  // Payment fields
  paymentStatus:   {
    type: String,
    enum: ["Pending", "Awaiting Verification", "Paid", "Failed"],
    default: "Pending"
  },
  paymentId:       { type: String, default: "" },
  upiTxnRef:       { type: String, default: "" },
  upiUtr:          { type: String, default: "" },
  razorpayOrderId: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);