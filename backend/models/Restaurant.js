const mongoose = require("mongoose");

const restaurantSchema = new mongoose.Schema(
{
  name: {
    type: String,
    required: true
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  address: {
    type: String,
    default: ""
  },

  landmark: {
    type: String,
    default: ""
  },

  city: {
    type: String,
    default: ""
  },

  state: {
    type: String,
    default: ""
  },

  pincode: {
    type: String,
    default: ""
  },

  latitude: {
    type: Number,
    default: null
  },

  longitude: {
    type: Number,
    default: null
  },

  openingHours: {
    type: String,
    default: ""
  },

  phone: {
    type: String
  },

  cuisine: {
    type: String
  },

  // 👈 Add this field to store the uploaded image path
  image: {
    type: String
  }

},
{ timestamps: true }
);

module.exports = mongoose.model("Restaurant", restaurantSchema);