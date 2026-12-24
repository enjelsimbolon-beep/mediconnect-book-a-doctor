const mongoose = require("mongoose");

// Connects the server to MongoDB. On failure the server stops with a clear message.
const connectToDB = async () => {
  const uri = process.env.MONGO_DB || process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_DB is missing in .env (run: npm run setup)");
    process.exit(1);
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    // Make sure indexes (unique email, unique slot) exist before accepting requests
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    console.log("Connected to MongoDB");
  } catch (err) {
    console.error(`Could not connect to MongoDB: ${err.message}`);
    console.error("Check: is MongoDB running and is MONGO_DB in .env correct?");
    process.exit(1);
  }
};

module.exports = connectToDB;
