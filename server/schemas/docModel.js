const mongoose = require("mongoose");

const docModel = new mongoose.Schema(
  {
    // unique: one user can have only one doctor profile (one-to-one relation in the ERD)
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, unique: true },
    fullName: {
      type: String,
      required: [true, "full Name is required"],
      trim: true,
      set: (v) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : v),
    },
    email: { type: String, required: [true, "email is required"] },
    phone: { type: String, required: [true, "phone is required"] },
    address: { type: String, required: [true, "address required"] },
    specialization: { type: String, required: [true, "specialization is required"], trim: true },
    experience: { type: Number, required: [true, "experience is required"], min: 0, max: 80 },
    fees: { type: Number, required: [true, "fees is required"], min: 0 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    timings: { type: [String], required: [true, "work time required"] }, // ["08:00","12:00"]
    workDays: { type: [Number], default: [1, 2, 3, 4, 5] }, // 0 = Sunday ... 6 = Saturday
    daysOff: { type: [String], default: [] }, // days off, "YYYY-MM-DD"
  },
  { timestamps: true }
);

module.exports = mongoose.model("doctor", docModel);
