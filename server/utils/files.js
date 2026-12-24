const path = require("path");
const fs = require("fs");
const { HttpError } = require("./httpError");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

const toDocument = (file) =>
  file && {
    id: file.filename,
    // multer reads file names as latin1; convert back to utf8
    filename: Buffer.from(file.originalname, "latin1").toString("utf8"),
    path: `/uploads/${file.filename}`,
    size: file.size,
    uploadedAt: new Date(),
  };

const sendDocument = (res, document) => {
  if (!document?.id) throw new HttpError(404, "Document not found");
  const file = path.join(UPLOAD_DIR, path.basename(document.id));
  if (!fs.existsSync(file)) throw new HttpError(404, "File not found");
  res.download(file, document.filename);
};

const removeFile = (file) => file && fs.unlink(file.path, () => {});

module.exports = { toDocument, sendDocument, removeFile };
