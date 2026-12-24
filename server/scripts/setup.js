// Creates .env from .env.example and fills a random JWT_KEY
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = path.join(__dirname, "..");
const target = path.join(root, ".env");
if (fs.existsSync(target)) {
  console.log(".env already exists, not changed.");
} else {
  const content = fs
    .readFileSync(path.join(root, ".env.example"), "utf8")
    .replace(/^JWT_KEY=.*$/m, `JWT_KEY=${crypto.randomBytes(32).toString("hex")}`);
  fs.writeFileSync(target, content);
  console.log(".env file created.");
}
