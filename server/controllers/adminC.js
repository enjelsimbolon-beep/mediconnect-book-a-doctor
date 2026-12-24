const docSchema = require("../schemas/docModel");
const userSchema = require("../schemas/userModel");
const appointmentSchema = require("../schemas/appointmentModel");
const ticketSchema = require("../schemas/ticketModel");
const cache = require("../utils/cache");
const { HttpError } = require("../utils/httpError");
const { notifyUser } = require("../utils/notify");
const { cancelUpcoming } = require("../utils/schedule");

const getAllUsersControllers = async (req, res) => {
  // Patient medical data and documents are intentionally not sent to admins (privacy)
  const users = await userSchema
    .find({})
    .select("fullName email phone type isdoctor isBlocked createdAt")
    .sort("-createdAt");
  res.send({ message: "Users data list", success: true, data: users });
};

const getAllDoctorsControllers = async (req, res) => {
  const docUsers = await docSchema.find({}).sort("-createdAt");
  res.send({ message: "doctor Users data list", success: true, data: docUsers });
};

const setDoctorStatus = async (doctorId, status) => {
  const doctor = await docSchema.findById(String(doctorId));
  if (!doctor) throw new HttpError(404, "Doctor not found");
  if (doctor.status === status) throw new HttpError(409, `Doctor is already ${status}`);
  doctor.status = status;
  await doctor.save();
  await userSchema.updateOne({ _id: doctor.userId }, { isdoctor: status === "approved" });
  cache.clear("approved-doctors");
  if (status === "rejected") {
    await cancelUpcoming({ doctorId: doctor._id }, "The doctor is no longer available.");
  }
  await notifyUser(doctor.userId, {
    type: `doctor-account-${status}`,
    subject: `Doctor account ${status}`,
    message: `Your Doctor account has been ${status}`,
    onClickPath: "/userhome",
    external: true,
  });
  return doctor;
};

const getStatusApproveController = async (req, res) => {
  const data = await setDoctorStatus(req.body.doctorId, "approved");
  res.send({ message: "Successfully updated approve status of the doctor!", success: true, data });
};

const getStatusRejectController = async (req, res) => {
  const data = await setDoctorStatus(req.body.doctorId, "rejected");
  res.send({ message: "Successfully updated Rejected status of the doctor!", success: true, data });
};

const displayAllAppointmentController = async (req, res) => {
  // Admins see the schedule, not medical notes or documents
  const data = await appointmentSchema
    .find()
    .select("userInfo.fullName doctorInfo.fullName doctorInfo.specialization date status createdAt")
    .sort("-date");
  res.send({ success: true, message: "successfully fetched All Appointments", data });
};

const blockUserController = async (req, res) => {
  const { userid, blocked } = req.body;
  if (String(userid) === String(req.userId)) throw new HttpError(400, "You cannot block yourself");
  const user = await userSchema.findByIdAndUpdate(String(userid), { isBlocked: blocked === true }, { returnDocument: "after" });
  if (!user) throw new HttpError(404, "User not found");
  cache.clear("approved-doctors");
  if (user.isBlocked) {
    await cancelUpcoming({ userId: user._id }, "The patient account is no longer active.");
    const doctor = await docSchema.findOne({ userId: user._id });
    if (doctor) await cancelUpcoming({ doctorId: doctor._id }, "The doctor is no longer available.");
  }
  res.send({ success: true, message: user.isBlocked ? "User blocked" : "User unblocked" });
};

const getTicketsController = async (req, res) => {
  res.send({ success: true, data: await ticketSchema.find().sort({ status: 1, createdAt: -1 }) });
};

const replyTicketController = async (req, res) => {
  const reply = String(req.body.reply ?? "").trim();
  if (!reply) throw new HttpError(400, "Reply is required");
  const ticket = await ticketSchema.findByIdAndUpdate(
    String(req.body.ticketId),
    { reply, status: "resolved" },
    { returnDocument: "after", runValidators: true }
  );
  if (!ticket) throw new HttpError(404, "Ticket not found");
  await notifyUser(ticket.userId, {
    type: "support-reply",
    subject: "Support replied",
    message: `Support replied to "${ticket.subject}"`,
    onClickPath: "/userhome?menu=support",
    external: true,
  });
  res.send({ success: true, message: "Reply sent", data: ticket });
};

module.exports = {
  getAllUsersControllers,
  getAllDoctorsControllers,
  getStatusApproveController,
  getStatusRejectController,
  displayAllAppointmentController,
  blockUserController,
  getTicketsController,
  replyTicketController,
};
