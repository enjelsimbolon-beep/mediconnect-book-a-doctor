const moment = require("moment");
const docSchema = require("../schemas/docModel");
const appointmentSchema = require("../schemas/appointmentModel");
const userSchema = require("../schemas/userModel");
const cache = require("../utils/cache");
const { HttpError } = require("../utils/httpError");
const { notifyUser } = require("../utils/notify");
const { validTimings, DATE } = require("../utils/schedule");
const { sendDocument } = require("../utils/files");

const getDoctor = async (req) => {
  const doctor = await docSchema.findOne({ userId: req.userId, status: "approved" });
  if (!doctor) throw new HttpError(403, "You are not an approved doctor");
  return doctor;
};

// Doctors can only open their own appointments
const getOwnAppointment = async (req, id) => {
  const doctor = await getDoctor(req);
  const appointment = await appointmentSchema.findOne({ _id: String(id), doctorId: doctor._id });
  if (!appointment) throw new HttpError(404, "Appointment not found");
  return appointment;
};

const getProfileController = async (req, res) => {
  res.send({ success: true, data: await getDoctor(req) });
};

/// profile, working hours, working days and days off
const updateDoctorProfileController = async (req, res) => {
  const doctor = await getDoctor(req);
  const allowed = ["fullName", "phone", "email", "address", "specialization", "experience", "fees", "timings", "workDays", "daysOff"];
  const changes = Object.fromEntries(allowed.filter((k) => k in req.body).map((k) => [k, req.body[k]]));
  if ("timings" in changes && !validTimings(changes.timings)) {
    throw new HttpError(400, "End time must be at least 30 minutes after start time");
  }
  if ("workDays" in changes) {
    const days = changes.workDays;
    if (!Array.isArray(days) || !days.length || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
      throw new HttpError(400, "Choose at least one working day");
    }
  }
  if ("daysOff" in changes) {
    const off = changes.daysOff;
    if (!Array.isArray(off) || off.some((d) => !moment(d, DATE, true).isValid())) {
      throw new HttpError(400, "Days off must be valid dates");
    }
  }
  doctor.set(changes);
  await doctor.save();
  cache.clear("approved-doctors");
  res.send({ success: true, data: doctor, message: "successfully updated profile" });
};

const getAllDoctorAppointmentsController = async (req, res) => {
  const doctor = await getDoctor(req);
  const allAppointments = await appointmentSchema.find({ doctorId: doctor._id }).sort("-date");
  res.send({ message: "All the appointments are listed below.", success: true, data: allAppointments });
};

// Allowed status changes
const NEXT = { pending: ["approved", "rejected"], approved: ["completed", "cancelled"] };

const handleStatusController = async (req, res) => {
  const { appointmentId, status } = req.body;
  const a = await getOwnAppointment(req, appointmentId);
  if (!NEXT[a.status]?.includes(status)) {
    throw new HttpError(409, `Cannot change status from ${a.status} to ${status}`);
  }
  if (status === "completed" && a.date.slice(0, 10) > moment().format(DATE)) {
    throw new HttpError(409, "This appointment cannot be completed before its date");
  }
  a.status = status;
  a.active = status === "approved";
  await a.save();

  const d = a.doctorInfo;
  const detail = {
    approved: `Scheduled: Dr. ${d.fullName} confirmed your appointment on ${a.date} at ${d.address}`,
    rejected: `Dr. ${d.fullName} could not accept your appointment on ${a.date}. Please choose another time`,
    cancelled: `Dr. ${d.fullName} cancelled your appointment on ${a.date}`,
    completed: `Your visit with Dr. ${d.fullName} on ${a.date} is completed`,
  };
  await notifyUser(a.userId, {
    type: "status-updated",
    subject: `Appointment ${status}`,
    message: detail[status],
    onClickPath: "/userhome?menu=appointments",
    external: true,
  });
  res.send({ success: true, message: "Successfully updated the appointment status", data: a });
};

/// visit notes, prescription and follow-up for the patient
const visitSummaryController = async (req, res) => {
  const a = await getOwnAppointment(req, req.body.appointmentId);
  if (a.status !== "completed") throw new HttpError(409, "Complete the appointment first");
  const clean = (v) => String(v ?? "").trim().slice(0, 4000);
  const summary = clean(req.body.summary);
  if (!summary) throw new HttpError(400, "Visit summary is required");
  a.visit = {
    summary,
    prescription: clean(req.body.prescription),
    followUp: clean(req.body.followUp),
    updatedAt: new Date(),
  };
  await a.save();
  await notifyUser(a.userId, {
    type: "visit-summary",
    subject: "Your visit summary is ready",
    // Medical content is not sent by email/SMS; the patient reads it in the app
    message: `Dr. ${a.doctorInfo.fullName} shared the summary of your visit on ${a.date}. Open MediConnect to read it`,
    onClickPath: "/userhome?menu=appointments",
    external: true,
  });
  res.send({ success: true, message: "Visit summary saved", data: a });
};

/// patient record: only for patients who have an appointment with this doctor
const patientRecordController = async (req, res) => {
  const a = await getOwnAppointment(req, req.query.appointId);
  if (!["pending", "approved", "completed"].includes(a.status)) {
    throw new HttpError(403, "Patient record is closed for this appointment");
  }
  const patient = await userSchema.findById(a.userId).select("fullName email phone medical");
  const history = await appointmentSchema
    .find({ userId: a.userId, doctorId: a.doctorId, status: "completed" })
    .select("date reason visit")
    .sort("-date");
  res.send({ success: true, data: { patient, history } });
};

const documentDownloadController = async (req, res) => {
  const a = await getOwnAppointment(req, req.query.appointId);
  sendDocument(res, a.document);
};

module.exports = {
  getProfileController,
  updateDoctorProfileController,
  getAllDoctorAppointmentsController,
  handleStatusController,
  visitSummaryController,
  patientRecordController,
  documentDownloadController,
};
