// Fills sample data (all people here are fictional). Safe to run more than once.
// node scripts/seed.js          -> add sample data if it is not there yet
// node scripts/seed.js --reset  -> DELETES the whole database, then fills it again
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
process.env.TZ = process.env.APP_TIMEZONE || "Asia/Jakarta";
const bcrypt = require("bcryptjs");
const moment = require("moment");
const mongoose = require("mongoose");
const userSchema = require("../schemas/userModel");
const docSchema = require("../schemas/docModel");
const appointmentSchema = require("../schemas/appointmentModel");

const PASSWORD = "password123";
const DOCTORS = [
  ["Smith Wijaya", "smith", "Family Physician", "Cikarang, Bekasi", 12, 150000, ["08:00", "14:00"], [1, 2, 3, 4, 5, 6]],
  ["Ratna Kusuma", "ratna", "Pediatrics", "Cikarang, Bekasi", 8, 200000, ["09:00", "15:00"], [1, 2, 3, 4, 5]],
  ["Bima Santoso", "bima", "Cardiology", "Menteng, Jakarta", 15, 350000, ["13:00", "18:00"], [1, 3, 5]],
  ["Laras Putri", "laras", "ENT", "Bandung", 6, 175000, ["07:00", "12:00"], [1, 2, 3, 4, 5, 6]],
  ["Yoga Pratama", "yoga", "Dermatology", "Grogol, Jakarta", 5, 225000, ["10:00", "17:00"], [2, 3, 4, 5, 6]],
];

const seed = async ({ reset = false } = {}) => {
  if (reset) await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  if (await userSchema.exists({ email: "admin@mediconnect.test" })) {
    console.log("Sample data already exists.");
    return;
  }
  const password = await bcrypt.hash(PASSWORD, 10);
  const add = (fullName, name, extra = {}) =>
    userSchema.create({ fullName, email: `${name}@mediconnect.test`, phone: "081200000000", password, type: "user", ...extra });

  await add("Admin", "admin", { type: "admin" });
  const john = await add("John", "john", {
    medical: { dateOfBirth: "1995-04-12", gender: "Male", bloodType: "O", address: "Cikarang", allergies: "Penicillin" },
  });

  const doctors = [];
  for (const [fullName, name, specialization, address, experience, fees, timings, workDays] of DOCTORS) {
    const u = await add(fullName, name, { isdoctor: true });
    doctors.push(
      await docSchema.create({
        userId: u._id, fullName, email: u.email, phone: u.phone, address,
        specialization, experience, fees, timings, workDays, status: "approved",
      })
    );
  }
  // One application waiting for admin approval
  const dewi = await add("Dewi Anggraini", "dewi");
  await docSchema.create({
    userId: dewi._id, fullName: "Dewi Anggraini", email: dewi.email, phone: dewi.phone, address: "Bandung",
    specialization: "Dentistry", experience: 4, fees: 180000, timings: ["09:00", "16:00"],
  });

  const book = (doctor, date, status, extra = {}) =>
    appointmentSchema.create({
      userId: john._id, doctorId: doctor._id,
      userInfo: { fullName: john.fullName, email: john.email, phone: john.phone },
      doctorInfo: {
        fullName: doctor.fullName, specialization: doctor.specialization,
        address: doctor.address, phone: doctor.phone, fees: doctor.fees,
      },
      date: date.format("YYYY-MM-DD HH:mm"), status, active: ["pending", "approved"].includes(status), ...extra,
    });
  // Find the nearest working day so the sample schedule makes sense
  const workday = (doctor, start, step) => {
    const d = start.clone();
    while (!doctor.workDays.includes(d.day())) d.add(step, "days");
    const [hh, mm] = doctor.timings[0].split(":");
    return d.set({ hour: +hh + 1, minute: +mm, second: 0 });
  };
  const [smith, ratna, , laras] = doctors;
  await book(smith, workday(smith, moment().subtract(14, "days"), -1), "completed", {
    reason: "Routine check-up",
    visit: {
      summary: "Routine check-up. No concerns found today.",
      prescription: "None.",
      followUp: "Come back in 6 months for the next check-up.",
      updatedAt: new Date(),
    },
  });
  await book(smith, workday(smith, moment().subtract(1, "days"), -1), "approved", { reason: "Follow-up visit" });
  await book(smith, workday(smith, moment().add(3, "days"), 1), "pending", { reason: "Annual check-up" });
  await book(laras, workday(laras, moment().add(6, "days"), 1), "approved", { reason: "Ear check" });
  await book(ratna, workday(ratna, moment().subtract(30, "days"), -1), "cancelled");

  console.log(`Sample data ready. All accounts use the password: ${PASSWORD}`);
  console.log("  Admin  : admin@mediconnect.test");
  console.log("  Patient: john@mediconnect.test");
  console.log("  Doctor : smith@mediconnect.test (also ratna, bima, laras, yoga)");
  console.log("  Doctor applicant: dewi@mediconnect.test");
};

if (require.main === module) {
  (async () => {
    await mongoose.connect(process.env.MONGO_DB || process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    await seed({ reset: process.argv.includes("--reset") });
    await mongoose.disconnect();
  })().catch((e) => {
    console.error("Seed failed:", e.message);
    process.exit(1);
  });
}

module.exports = seed;
