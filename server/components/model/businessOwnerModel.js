const mongoose = require("mongoose");
const { businessConnection } = require("../config/dbConnect");

const BusinessOwnerSchema = new mongoose.Schema(
  {
    ownerName: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = businessConnection.model("BusinessOwner", BusinessOwnerSchema);
