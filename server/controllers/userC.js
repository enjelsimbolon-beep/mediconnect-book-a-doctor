const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const moment = require("moment");

const userSchema = require("../schemas/userModel");
const docSchema = require("../schemas/docModel");
const appointmentSchema = require("../schemas/appointmentModel");
const ticketSchema = require("../schemas/ticketModel");
const cache = require("../utils/cache");
const { HttpError } = require("../utils/httpError");
const { notifyUser, notifyAdmins } = require("../utils/notify");
const { validTimings, getFreeSlots, assertSlotFree, DATE, DATETIME } = require("../utils/schedule");
const { toDocument, sendDocument, removeFile } = require("../utils/files");

const text = (v, max = 500) => String(v ?? "").trim().slice(0, max);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v) => /^\+?[0-9][0-9\s-]{7,18}$/.test(v);

/// info for the Register page: does admin registration need a code?
const configController = async (req, res) => {
  res.send({ success: true, data: { adminCodeRequired: Boolean(process.env.ADMIN_REGISTER_CODE) } });
};

/// for registering the user
const registerController = async (req, res) => {
  const fullName = text(req.body.fullName, 100);
  const email = text(req.body.email, 150).toLowerCase();
  const phone = text(req.body.phone, 20);
  const password = String(req.body.password ?? "");
  const type = req.body.type === "admin" ? "admin" : "user";

  if (!fullName) throw new HttpError(400, "Full name is required");
  if (!isEmail(email)) throw new HttpError(400, "Please enter a valid email");
  if (!isPhone(phone)) throw new HttpError(400, "Please enter a valid phone number");
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Password must be 8 to 72 characters");
  }
  const code = process.env.ADMIN_REGISTER_CODE;
  if (type === "admin" && code && req.body.adminCode !== code) {
    throw new HttpError(403, "Admin code is not correct");
  }
  if (await userSchema.findOne({ email })) throw new HttpError(409, "User already exists");

  const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));
  // Only these fields are saved, so nobody can send isdoctor: true themselves
  await userSchema.create({ fullName, email, phone, type, password: hashedPassword });
  res.status(201).send({ message: "Register Success", success: true });
};

////for the login
const loginController = async (req, res) => {
  const user = await userSchema
    .findOne({ email: text(req.body.email, 150).toLowerCase() })
    .select("+password");
  const isMatch = user && (await bcrypt.compare(String(req.body.password ?? ""), user.password));
  if (!isMatch) throw new HttpError(401, "Invalid email or password");
  if (user.isBlocked) throw new HttpError(403, "Your account has been blocked");

  const token = jwt.sign({ id: user._id }, process.env.JWT_KEY, { expiresIn: "1d" });
  const userData = user.toObject();
  delete userData.password;
  res.send({ message: "Login success successfully", success: true, token, userData });
};

/// latest data of the logged-in user + status of their doctor application
const authController = async (req, res) => {
  const doctor = await docSchema.findOne({ userId: req.userId });
  res.send({ success: true, data: { ...req.user.toObject(), doctor } });
};

/// patient profile and medical information
const updateProfileController = async (req, res) => {
  const fullName = text(req.body.fullName, 100);
  const phone = text(req.body.phone, 20);
  if (!fullName) throw new HttpError(400, "Full name is required");
  if (!isPhone(phone)) throw new HttpError(400, "Please enter a valid phone number");
  const medical = req.body.medical || {};
  req.user.fullName = fullName;
  req.user.phone = phone;
  for (const key of Object.keys(userSchema.schema.paths)) {
    if (key.startsWith("medical.")) req.user.set(key, text(medical[key.split(".")[1]]));
  }
  await req.user.save();
  res.send({ message: "Profile updated", success: true, data: req.user });
};

/// for the doctor registration of user
const docController = async (req, res) => {
  const existing = await docSchema.findOne({ userId: req.userId });
  if (existing && existing.status !== "rejected") {
    throw new HttpError(409, `Your application is already ${existing.status}`);
  }
  const b = req.body.doctor || req.body;
  if (!validTimings(b.timings)) {
    throw new HttpError(400, "End time must be at least 30 minutes after start time");
  }
  const doctor = existing || new docSchema({ userId: req.userId });
  doctor.set({
    fullName: text(b.fullName, 100),
    email: text(b.email, 150),
    phone: text(b.phone, 20),
    address: text(b.address, 200),
    specialization: text(b.specialization, 80),
    experience: b.experience,
    fees: b.fees,
    timings: b.timings,
    status: "pending",
  });
  await doctor.save();
  await notifyAdmins({
    type: "apply-doctor-request",
    message: `${doctor.fullName} has applied for doctor registration`,
    onClickPath: "/adminhome?menu=doctors",
  });
  res.status(201).send({ success: true, message: "Doctor Registration request sent successfully" });
};

/// for the notification: move all to "read"
const getallnotificationController = async (req, res) => {
  // Pipeline update = one atomic operation, so new notifications are not lost
  const user = await userSchema.findByIdAndUpdate(
    req.userId,
    [
      {
        $set: {
          seennotification: { $concatArrays: ["$seennotification", "$notification"] },
          notification: [],
        },
      },
    ],
    { returnDocument: "after", updatePipeline: true }
  );
  res.send({ success: true, message: "All notifications marked as read", data: user });
};

/// for deleting the notification
const deleteallnotificationController = async (req, res) => {
  const user = await userSchema.findByIdAndUpdate(
    req.userId,
    { notification: [], seennotification: [] },
    { returnDocument: "after" }
  );
  res.send({ success: true, message: "Notifications deleted", data: user });
};

/// list of approved doctors, with search and filters
const getAllDoctorsControllers = async (req, res) => {
  let doctors = cache.get("approved-doctors");
  if (!doctors) {
    const blocked = await userSchema.find({ isBlocked: true }).distinct("_id");
    doctors = await docSchema.find({ status: "approved", userId: { $nin: blocked } }).sort("fullName");
    cache.set("approved-doctors", doctors);
  }
  const has = (a, b) => a.toLowerCase().includes(b);
  const search = text(req.query.search).toLowerCase();
  const location = text(req.query.location).toLowerCase();
  const specialization = text(req.query.specialization);
  const date = text(req.query.date);

  let result = doctors.filter(
    (d) =>
      (!search || has(d.fullName, search) || has(d.specialization, search)) &&
      (!location || has(d.address, location)) &&
      (!specialization || d.specialization === specialization)
  );
  if (date) {
    const free = await Promise.all(result.map((d) => getFreeSlots(d, date)));
    result = result.filter((d, i) => free[i].length > 0);
  }
  res.send({
    message: "doctor Users data list",
    success: true,
    data: result,
    specializations: [...new Set(doctors.map((d) => d.specialization))].sort(),
  });
};

const findBookableDoctor = async (id) => {
  const doctor = await docSchema.findOne({ _id: String(id), status: "approved" }).populate("userId", "isBlocked");
  if (!doctor || doctor.userId?.isBlocked) throw new HttpError(404, "Doctor is not available");
  return doctor;
};

/// free time slots (live availability)
const getSlotsController = async (req, res) => {
  const doctor = await findBookableDoctor(req.query.doctorId);
  const date = text(req.query.date);
  if (moment(date, DATE).isAfter(moment().add(90, "days"))) {
    throw new HttpError(400, "Bookings are open for the next 90 days");
  }
  res.send({ success: true, data: await getFreeSlots(doctor, date) });
};

const slotTaken = (error) =>
  error.code === 11000 ? new HttpError(409, "This time slot was just taken, please choose another one") : error;

////appointment booking
const appointmentController = async (req, res) => {
  try {
    const doctor = await findBookableDoctor(req.body.doctorId);
    const date = text(req.body.date);
    if (moment(date, DATETIME).isAfter(moment().add(91, "days").startOf("day"))) {
      throw new HttpError(400, "Bookings are open for the next 90 days");
    }
    await assertSlotFree(doctor, date);
    const clash = await appointmentSchema.exists({ userId: req.userId, date, active: true });
    if (clash) throw new HttpError(409, "You already have another appointment at this time");

    const document = toDocument(req.file);
    const appointment = await appointmentSchema.create({
      userId: req.userId,
      doctorId: doctor._id,
      userInfo: { fullName: req.user.fullName, email: req.user.email, phone: req.user.phone },
      doctorInfo: {
        fullName: doctor.fullName,
        specialization: doctor.specialization,
        address: doctor.address,
        phone: doctor.phone,
        fees: doctor.fees,
      },
      date,
      reason: text(req.body.reason),
      document,
    });
    if (document) await userSchema.updateOne({ _id: req.userId }, { $push: { documents: document } });

    await notifyUser(doctor.userId._id, {
      type: "New Appointment",
      subject: "New appointment request",
      message: `New appointment request from ${req.user.fullName} for ${date}`,
      onClickPath: "/userhome?menu=appointments",
      external: true,
    });
    await notifyUser(req.userId, {
      type: "appointment-requested",
      subject: "Appointment request received",
      message: `Your request to Dr. ${doctor.fullName} for ${date} is under review`,
      onClickPath: "/userhome?menu=appointments",
      external: true,
    });
    res.status(201).send({
      message: "Appointment request sent, it is now under review",
      success: true,
      data: appointment,
    });
  } catch (error) {
    removeFile(req.file); // do not leave the file behind when booking fails
    throw slotTaken(error);
  }
};

const getAllUserAppointments = async (req, res) => {
  const allAppointments = await appointmentSchema.find({ userId: req.userId }).sort("-date");
  const doctors = await docSchema.find({ _id: { $in: allAppointments.map((a) => a.doctorId) } });
  const data = allAppointments.map((a) => ({
    ...a.toObject(),
    docName: doctors.find((d) => d._id.equals(a.doctorId))?.fullName || a.doctorInfo.fullName || "",
  }));
  res.send({ message: "All the appointments are listed below.", success: true, data });
};

const findOwnActive = async (req) => {
  const a = await appointmentSchema.findOne({ _id: String(req.body.appointmentId), userId: req.userId });
  if (!a) throw new HttpError(404, "Appointment not found");
  if (!a.active) throw new HttpError(409, `This appointment is already ${a.status}`);
  if (moment(a.date, DATETIME).isBefore(moment())) {
    throw new HttpError(409, "This appointment time has already passed");
  }
  return a;
};

const tellDoctor = async (a, message, type) => {
  const doctor = await docSchema.findById(a.doctorId);
  if (doctor) {
    await notifyUser(doctor.userId, {
      type, message, subject: "Appointment update",
      onClickPath: "/userhome?menu=appointments", external: true,
    });
  }
};

const cancelAppointmentController = async (req, res) => {
  const a = await findOwnActive(req);
  a.status = "cancelled";
  a.active = false;
  await a.save();
  await tellDoctor(a, `${a.userInfo.fullName} cancelled the appointment on ${a.date}`, "appointment-cancelled");
  res.send({ message: "Appointment cancelled", success: true, data: a });
};

/// reschedule: back to "pending" because the doctor must approve the new time
const rescheduleAppointmentController = async (req, res) => {
  const a = await findOwnActive(req);
  const doctor = await findBookableDoctor(a.doctorId);
  const date = text(req.body.date);
  await assertSlotFree(doctor, date);
  if (await appointmentSchema.exists({ userId: req.userId, date, active: true })) {
    throw new HttpError(409, "You already have another appointment at this time");
  }
  const old = a.date;
  a.set({ date, status: "pending", reminderSent: false });
  try {
    await a.save();
  } catch (error) {
    throw slotTaken(error);
  }
  await tellDoctor(a, `${a.userInfo.fullName} asks to move the appointment from ${old} to ${date}`, "appointment-rescheduled");
  res.send({ message: "New time requested, waiting for the doctor", success: true, data: a });
};

const getDocsController = async (req, res) => {
  res.send({ message: "All documents are listed below.", success: true, data: req.user.documents });
};

const addDocController = async (req, res) => {
  if (!req.file) throw new HttpError(400, "Please choose a file");
  const document = toDocument(req.file);
  await userSchema.updateOne({ _id: req.userId }, { $push: { documents: document } });
  res.status(201).send({ message: "Document saved", success: true, data: document });
};

const downloadDocController = async (req, res) => {
  sendDocument(res, req.user.documents.find((d) => d.id === req.query.docId));
};

/// support / disputes
const createTicketController = async (req, res) => {
  const ticket = await ticketSchema.create({
    userId: req.userId,
    userName: req.user.fullName,
    userEmail: req.user.email,
    subject: text(req.body.subject, 150),
    message: text(req.body.message, 3000),
  });
  await notifyAdmins({
    type: "support-ticket",
    message: `New support message from ${ticket.userName}: ${ticket.subject}`,
    onClickPath: "/adminhome?menu=support",
  });
  res.status(201).send({ message: "Your message was sent to the support team", success: true, data: ticket });
};

const getTicketsController = async (req, res) => {
  res.send({ success: true, data: await ticketSchema.find({ userId: req.userId }).sort("-createdAt") });
};

module.exports = {
  configController,
  registerController,
  loginController,
  authController,
  updateProfileController,
  docController,
  getallnotificationController,
  deleteallnotificationController,
  getAllDoctorsControllers,
  getSlotsController,
  appointmentController,
  getAllUserAppointments,
  cancelAppointmentController,
  rescheduleAppointmentController,
  getDocsController,
  addDocController,
  downloadDocController,
  createTicketController,
  getTicketsController,
};
