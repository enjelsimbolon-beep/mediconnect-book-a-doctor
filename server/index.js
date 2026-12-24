const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

//////dotenv config/////////////////////
dotenv.config({ path: path.join(__dirname, ".env") });
process.env.TZ = process.env.APP_TIMEZONE || "Asia/Jakarta"; // doctor working hours use this time zone

const connectToDB = require("./config/connectToDB");
const { sendReminders } = require("./utils/schedule");

const app = express();

/////////////////middlewares////////////////
const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim());
app.use(cors({ origin: origins, exposedHeaders: ["Content-Disposition"] }));
app.use(express.json());

/////////routes//////////////////////
app.get("/", (req, res) => res.send({ message: "MediConnect API is running", success: true }));
app.use("/api/user", require("./routes/userRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/doctor", require("./routes/doctorRoutes"));
app.use((req, res) => res.status(404).send({ message: "Endpoint not found", success: false }));

/////////error handler (must be last)/////////
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || 500;
  let message = err.message;
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)[0].message;
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid id";
  } else if (err.name === "VersionError") {
    status = 409;
    message = "This appointment was just changed, please refresh and try again";
  } else if (err.name === "MulterError") {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "File is too large (max 5 MB)" : "Upload failed";
  } else if (err.code === 11000) {
    status = 409;
    message = "This data already exists";
  }
  if (status >= 500) {
    console.error(err);
    message = "Something went wrong";
  }
  res.status(status).send({ message, success: false });
});

const start = async () => {
  if (!process.env.JWT_KEY) {
    console.error("JWT_KEY is missing in .env (run: npm run setup)");
    process.exit(1);
  }
  await connectToDB();
  const PORT = process.env.PORT || 8000;
  const remind = () => sendReminders().catch((e) => console.error("Reminder error:", e.message));
  remind();
  setInterval(remind, 5 * 60 * 1000).unref();
  return app.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
};

if (require.main === module) start();

module.exports = { app, start };
