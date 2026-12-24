const moment = require("moment");
const appointmentSchema = require("../schemas/appointmentModel");
const { HttpError } = require("./httpError");
const { notifyUser } = require("./notify");

const SLOT_MINUTES = 30;
const DATE = "YYYY-MM-DD";
const DATETIME = "YYYY-MM-DD HH:mm";

const validTimings = (t) =>
  Array.isArray(t) &&
  t.length === 2 &&
  t.every((x) => moment(x, "HH:mm", true).isValid()) &&
  moment(t[1], "HH:mm").diff(moment(t[0], "HH:mm"), "minutes") >= SLOT_MINUTES;

// Free 30-minute slots for one doctor on one date
const getFreeSlots = async (doctor, date) => {
  const day = moment(date, DATE, true);
  if (!day.isValid()) throw new HttpError(400, "Invalid date, use YYYY-MM-DD");
  if (!doctor.workDays.includes(day.day()) || doctor.daysOff.includes(date)) return [];

  const taken = new Set(
    (
      await appointmentSchema
        .find({ doctorId: doctor._id, active: true, date: { $gte: date, $lt: `${date} 99` } })
        .select("date")
    ).map((a) => a.date)
  );

  const slots = [];
  const end = moment(`${date} ${doctor.timings[1]}`, DATETIME);
  const cursor = moment(`${date} ${doctor.timings[0]}`, DATETIME);
  while (cursor.clone().add(SLOT_MINUTES, "minutes").isSameOrBefore(end)) {
    if (cursor.isAfter(moment()) && !taken.has(cursor.format(DATETIME))) {
      slots.push(cursor.format("HH:mm"));
    }
    cursor.add(SLOT_MINUTES, "minutes");
  }
  return slots;
};

const assertSlotFree = async (doctor, dateTime) => {
  if (!moment(dateTime, DATETIME, true).isValid()) {
    throw new HttpError(400, "Please choose a valid date and time");
  }
  const [date, time] = dateTime.split(" ");
  const free = await getFreeSlots(doctor, date);
  if (!free.includes(time)) {
    throw new HttpError(409, "This time slot is not available, please choose another one");
  }
};

// Used when a doctor is rejected or an account is blocked: upcoming appointments are cancelled and the other party is notified
const cancelUpcoming = async (filter, message) => {
  const list = await appointmentSchema
    .find({ ...filter, active: true, date: { $gte: moment().format(DATETIME) } })
    .populate("doctorId", "userId");
  for (const a of list) {
    a.status = "cancelled";
    a.active = false;
    await a.save();
    const to = filter.userId ? a.doctorId?.userId : a.userId;
    if (to) {
      await notifyUser(to, {
        type: "appointment-cancelled",
        subject: "Appointment cancelled",
        message: `Appointment on ${a.date} was cancelled. ${message}`,
        onClickPath: "/userhome?menu=appointments",
        external: true,
      });
    }
  }
};

// Automatic reminders for appointments in the next 24 hours
const sendReminders = async () => {
  const query = {
    status: "approved",
    reminderSent: false,
    date: { $gte: moment().format(DATETIME), $lte: moment().add(24, "hours").format(DATETIME) },
  };
  let a;
  // Marked atomically first, so a reminder is never sent twice
  while ((a = await appointmentSchema.findOneAndUpdate(query, { reminderSent: true }))) {
    await notifyUser(a.userId, {
      type: "appointment-reminder",
      subject: "Appointment reminder",
      message: `Reminder: appointment with Dr. ${a.doctorInfo.fullName} on ${a.date} at ${a.doctorInfo.address}`,
      onClickPath: "/userhome?menu=appointments",
      external: true,
    });
  }
};

module.exports = {
  DATE, DATETIME, validTimings, getFreeSlots, assertSlotFree, cancelUpcoming, sendReminders,
};
