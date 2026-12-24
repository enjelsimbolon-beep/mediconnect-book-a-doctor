const mongoose = require("mongoose");

const appointmentModel = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
    userInfo: { type: Object, default: {}, required: true },
    doctorInfo: { type: Object, default: {}, required: true },
    date: { type: String, required: true }, // "YYYY-MM-DD HH:mm"
    reason: { type: String, default: "" },
    document: { type: Object },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "completed", "cancelled"],
      default: "pending",
    },
    // true while the appointment still holds the slot (pending/approved)
    active: { type: Boolean, default: true },
    reminderSent: { type: Boolean, default: false },
    // Visit summary written by the doctor
    visit: {
      summary: { type: String, default: "" },
      prescription: { type: String, default: "" },
      followUp: { type: String, default: "" },
      updatedAt: { type: Date },
    },
  },
  // optimisticConcurrency: simultaneous changes (e.g. patient cancels while doctor approves) do not overwrite each other
  { timestamps: true, optimisticConcurrency: true }
);

// The database itself guarantees one doctor slot cannot be booked by two people
appointmentModel.index(
  { doctorId: 1, date: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);

module.exports = mongoose.model("appointment", appointmentModel);
