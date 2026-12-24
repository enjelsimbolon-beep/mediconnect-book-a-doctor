const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const { HttpError } = require("../utils/httpError");

const ALLOWED = [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"];

// Random file names on disk so they never collide and cannot be guessed
const storage = multer.diskStorage({
  destination: path.join(__dirname, "..", "uploads"),
  filename: (req, file, cb) =>
    cb(
      null,
      `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${path.extname(file.originalname).toLowerCase()}`
    ),
});

module.exports = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(new HttpError(400, "Only PDF, JPG, PNG, DOC or DOCX files are allowed")),
});
