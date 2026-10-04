const mongoose = require("mongoose");

const restaurantSchema = new mongoose.Schema(
{
  name: {
    type: String,
    required: true
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  address: {
    type: String,
    required: true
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