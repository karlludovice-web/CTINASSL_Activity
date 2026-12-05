const mongoose = require("mongoose");
const { customerConnection } = require("../config/dbConnect");

const CustomerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    reviewDisplayName: {
      type: String,
      enum: ["full", "first_name", "anonymous"],
      default: "full",
    },
  },
  { timestamps: true },
);

module.exports = customerConnection.model("Customer", CustomerSchema);
