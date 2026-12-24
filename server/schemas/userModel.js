const mongoose = require("mongoose");

const userModel = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      set: (v) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : v), // capitalise the first letter
    },
    email: {
      type: String,
      required: [true, "email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: [true, "password is required"], select: false },
    phone: { type: String, required: [true, "phone is required"] },
    type: { type: String, enum: ["user", "admin"], required: [true, "type is required"] },
    isdoctor: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    notification: { type: Array, default: [] }, // unread
    seennotification: { type: Array, default: [] }, // read
    documents: { type: Array, default: [] }, // patient's own medical documents
    // Patient profile and medical information
    medical: {
      dateOfBirth: { type: String, default: "" },
      gender: { type: String, default: "" },
      bloodType: { type: String, default: "" },
      address: { type: String, default: "" },
      allergies: { type: String, default: "" },
      conditions: { type: String, default: "" },
      medications: { type: String, default: "" },
      insurance: { type: String, default: "" },
      emergencyContact: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("user", userModel);
