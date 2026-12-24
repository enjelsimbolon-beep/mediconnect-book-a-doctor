const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");
const userSchema = require("../schemas/userModel");

const LOG_DIR = path.join(__dirname, "..", "logs");

// Simulation mode: when email/SMS is not configured, messages are written to logs/outbox.log
const writeOutbox = (channel, to, text) => {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  const line = `${new Date().toISOString()} [${channel} - SIMULATION] to ${to}: ${text}\n`;
  fs.appendFileSync(path.join(LOG_DIR, "outbox.log"), line);
};

const sendEmail = async (to, subject, text) => {
  if (!process.env.SMTP_HOST) return writeOutbox("EMAIL", to, `${subject} | ${text}`);
  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
};

const sendSms = async (to, text) => {
  const { TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM } = process.env;
  if (!TWILIO_SID) return writeOutbox("SMS", to, text);
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${TWILIO_SID}:${TWILIO_TOKEN}`).toString("base64")}`,
      },
      body: new URLSearchParams({ To: to, From: TWILIO_FROM, Body: text }),
    }
  );
  if (!response.ok) throw new Error(`Twilio rejected the SMS (${response.status})`);
};

// In-app notification; when external = true, also sent by email and SMS
const notifyUser = async (userId, { type, message, onClickPath, subject, external = false }) => {
  const user = await userSchema.findByIdAndUpdate(userId, {
    $push: { notification: { type, message, onClickPath, createdAt: new Date() } },
  });
  if (!user || !external) return;
  // An email/SMS failure must not break the booking; it is only logged
  const results = await Promise.allSettled([
    sendEmail(user.email, subject || "MediConnect", message),
    sendSms(user.phone, `MediConnect: ${message}`),
  ]);
  results
    .filter((r) => r.status === "rejected")
    .forEach((r) => console.error("Failed to send message:", r.reason.message));
};

const notifyAdmins = async (payload) => {
  const admins = await userSchema.find({ type: "admin" }).select("_id");
  await Promise.all(admins.map((a) => notifyUser(a._id, payload)));
};

module.exports = { notifyUser, notifyAdmins };
