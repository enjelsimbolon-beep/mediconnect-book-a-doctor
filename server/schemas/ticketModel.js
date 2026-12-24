const mongoose = require("mongoose");

// Support / dispute ticket between a user and the admin (Platform Governance)
const ticketModel = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    subject: { type: String, required: [true, "subject is required"], maxlength: 150 },
    message: { type: String, required: [true, "message is required"], maxlength: 3000 },
    reply: { type: String, default: "", maxlength: 3000 },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ticket", ticketModel);
