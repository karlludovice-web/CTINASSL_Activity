const mongoose = require("mongoose");
const { customerConnection } = require("../config/dbConnect");

const CustomerReviewSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    customerName: { type: String, required: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    type: { type: String, enum: ["Physical Store", "Website"], default: "Physical Store" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: "customer reviews" },
);

module.exports = customerConnection.model("CustomerReview", CustomerReviewSchema);
