// Runs the server WITHOUT installing MongoDB: uses a temporary MongoDB + sample data.
// The first run downloads MongoDB. Data is lost when the server stops.
const crypto = require("crypto");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

(async () => {
  console.log("Preparing a temporary MongoDB (first run needs a download)...");
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_DB = mongo.getUri("doctor");
  process.env.JWT_KEY = process.env.JWT_KEY || crypto.randomBytes(32).toString("hex");
  const { start } = require("../index");
  await start();
  await require("./seed")();
  process.on("SIGINT", async () => {
    await mongo.stop();
    process.exit(0);
  });
})().catch((e) => {
  console.error("Demo mode failed:", e.message);
  process.exit(1);
});
