const mongoose = require("mongoose");
const { businessConnection } = require("../config/dbConnect");

const BusinessSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BusinessOwner",
      required: true,
      index: true,
    },
  },
  { timestamps: true, collection: "businesses" },
);

BusinessSchema.index({ owner: 1, name: 1 });

module.exports = businessConnection.model("Business", BusinessSchema);
