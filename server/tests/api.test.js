// Tests the whole flow from registration to visit summary. Run: npm test
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { MongoMemoryServer } = require("mongodb-memory-server-core");

let mongo, server, base, mongoose, moment;
const uploads = path.join(__dirname, "..", "uploads");
const filesBefore = new Set(fs.readdirSync(uploads));

const call = async (method, url, { token, body, form } = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { "Content-Type": "application/json" }),
    },
    body: form || (body && JSON.stringify(body)),
  });
  const raw = await res.text();
  let json = {};
  try { json = JSON.parse(raw); } catch {}
  return { status: res.status, raw, ...json };
};
const get = (u, o) => call("GET", u, o);
const post = (u, o) => call("POST", u, o);

const account = async (name, type = "user") => {
  const body = { fullName: name, email: `${name}@t.test`, phone: "081234567890", password: "password123", type, isdoctor: true };
  assert.equal((await post("/api/user/register", { body })).status, 201);
  return (await post("/api/user/login", { body })).token;
};

before(async () => {
  Object.assign(process.env, {
    PORT: "0", JWT_KEY: "test-key", APP_TIMEZONE: "Asia/Jakarta",
    ADMIN_REGISTER_CODE: "", SMTP_HOST: "", TWILIO_SID: "",
  });
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_DB = mongo.getUri("test");
  server = await require("../index").start();
  mongoose = require("mongoose");
  moment = require("moment");
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await mongoose?.disconnect();
  await mongo?.stop();
  for (const f of fs.readdirSync(uploads)) if (!filesBefore.has(f)) fs.unlinkSync(path.join(uploads, f));
});

test("full MediConnect flow", async (t) => {
  const admin = await account("admin", "admin");
  const john = await account("john");
  const jane = await account("jane");
  const smith = await account("smith");
  let doctorId, date, appt;
  const application = {
    fullName: "smith", email: "smith@t.test", phone: "081234567890", address: "Cikarang",
    specialization: "Family Physician", experience: 10, fees: 150000, timings: ["08:00", "12:00"],
  };

  await t.test("register and login", async () => {
    const body = { fullName: "x", email: "john@t.test", phone: "081234567890", password: "password123" };
    assert.equal((await post("/api/user/register", { body })).status, 409, "duplicate email rejected");
    assert.equal((await post("/api/user/register", { body: { ...body, email: "b@t.test", password: "123" } })).status, 400);
    const r = await post("/api/user/login", { body: { email: "john@t.test", password: "salah" } });
    assert.equal(r.status, 401);
    assert.equal((await post("/api/user/login", { body: { email: { $ne: "" }, password: "password123" } })).status, 401);
    const me = await post("/api/user/getuserdata", { token: john });
    assert.equal(me.data.isdoctor, false, "isdoctor sent by the user is ignored");
    assert.equal(me.data.fullName, "John");
    assert.equal(me.data.password, undefined);
  });

  await t.test("RBAC: token and role", async () => {
    assert.equal((await get("/api/admin/getallusers")).status, 401);
    assert.equal((await get("/api/admin/getallusers", { token: "palsu" })).status, 401);
    assert.equal((await get("/api/admin/getallusers", { token: john })).status, 403);
    assert.equal((await get("/api/doctor/getdoctorappointments", { token: john })).status, 403);
  });

  await t.test("apply as doctor, then admin approves", async () => {
    const bad = { ...application, timings: ["12:00", "08:00"] };
    assert.equal((await post("/api/user/registerdoc", { token: smith, body: bad })).status, 400);
    assert.equal((await post("/api/user/registerdoc", { token: smith, body: application })).status, 201);
    assert.equal((await post("/api/user/registerdoc", { token: smith, body: application })).status, 409);
    assert.equal((await get("/api/user/getalldoctorsu", { token: john })).data.length, 0, "not approved = not listed");
    assert.equal((await post("/api/user/getuserdata", { token: admin })).data.notification.length, 1);
    doctorId = (await get("/api/admin/getalldoctors", { token: admin })).data[0]._id;
    assert.equal((await post("/api/admin/getapprove", { token: john, body: { doctorId } })).status, 403);
    assert.equal((await post("/api/admin/getapprove", { token: admin, body: { doctorId } })).success, true);
    assert.equal((await post("/api/user/getuserdata", { token: smith })).data.isdoctor, true);
  });

  await t.test("search and filter doctors", async () => {
    const list = async (q) => (await get(`/api/user/getalldoctorsu?${q}`, { token: john })).data.length;
    assert.equal(await list(""), 1);
    assert.equal(await list("search=smi"), 1);
    assert.equal(await list("location=bandung"), 0);
    assert.equal(await list("specialization=Family Physician"), 1);
    const sunday = moment().add(1, "week").day(0).format("YYYY-MM-DD");
    assert.equal(await list(`date=${sunday}`), 0, "Sunday is a day off");
  });

  await t.test("booking with document and unique slot", async () => {
    const day = moment().add(2, "days");
    while ([0, 6].includes(day.day())) day.add(1, "day");
    date = day.format("YYYY-MM-DD");
    const slots = async () => (await get(`/api/user/getslots?doctorId=${doctorId}&date=${date}`, { token: john })).data;
    assert.equal((await slots()).length, 8);

    const form = (time, name = "medical record é.pdf") => {
      const f = new FormData();
      f.append("doctorId", doctorId);
      f.append("date", `${date} ${time}`);
      f.append("reason", "Check-up");
      f.append("image", new Blob(["document content"]), name);
      return f;
    };
    assert.equal((await post("/api/user/getappointment", { token: john, form: form("08:15") })).status, 409);
    assert.equal((await post("/api/user/getappointment", { token: john, form: form("09:00", "virus.exe") })).status, 400);

    // Two people book the same slot at the same time: only one succeeds
    const race = await Promise.all([john, jane].map((token) => post("/api/user/getappointment", { token, form: form("09:00") })));
    assert.deepEqual(race.map((r) => r.status).sort(), [201, 409]);
    if (race[0].status !== 201) {
      await post("/api/user/cancelappointment", { token: jane, body: { appointmentId: race[1].data._id } });
      appt = (await post("/api/user/getappointment", { token: john, form: form("09:00") })).data;
    } else appt = race[0].data;
    assert.equal(appt.status, "pending");
    assert.equal((await slots()).length, 7);
    assert.equal((await get("/api/user/getDocsforuser", { token: john })).data[0].filename, "medical record é.pdf");
  });

  await t.test("doctor: download document, patient record, approve", async () => {
    const doc = await get(`/api/doctor/getdocumentdownload?appointId=${appt._id}`, { token: smith });
    assert.equal(doc.raw, "document content");
    const record = await get(`/api/doctor/patientrecord?appointId=${appt._id}`, { token: smith });
    assert.equal(record.data.patient.fullName, "John");
    const mine = (await get("/api/user/getDocsforuser", { token: john })).data[0].id;
    assert.equal((await get(`/api/user/getdocumentdownload?docId=${mine}`, { token: jane })).status, 404, "other people's documents are closed");

    const set = (status) => post("/api/doctor/handlestatus", { token: smith, body: { appointmentId: appt._id, status } });
    assert.equal((await set("completed")).status, 409, "pending cannot go straight to completed");
    assert.equal((await set("approved")).success, true);
    const me = await post("/api/user/getuserdata", { token: john });
    assert.match(me.data.notification.at(-1).message, /Scheduled/);
  });

  await t.test("reschedule and cancel", async () => {
    const move = (token, time) => post("/api/user/rescheduleappointment", { token, body: { appointmentId: appt._id, date: `${date} ${time}` } });
    assert.equal((await move(jane, "10:00")).status, 404, "not the owner");
    const r = await move(john, "10:00");
    assert.equal(r.data.status, "pending");
    assert.equal((await post("/api/user/cancelappointment", { token: john, body: { appointmentId: appt._id } })).success, true);
    assert.equal((await post("/api/user/cancelappointment", { token: john, body: { appointmentId: appt._id } })).status, 409);
  });

  await t.test("complete, visit summary and reminder", async () => {
    const Appointment = mongoose.model("appointment");
    await Appointment.updateOne({ _id: appt._id }, { status: "approved", active: true });
    const set = () => post("/api/doctor/handlestatus", { token: smith, body: { appointmentId: appt._id, status: "completed" } });
    assert.equal((await set()).status, 409, "not the day yet");
    const soon = moment().add(2, "hours").format("YYYY-MM-DD HH:mm");
    await Appointment.updateOne({ _id: appt._id }, { date: soon });
    const { sendReminders } = require("../utils/schedule");
    await sendReminders();
    await sendReminders();
    const n = (await post("/api/user/getuserdata", { token: john })).data.notification;
    assert.equal(n.filter((x) => x.type === "appointment-reminder").length, 1, "reminder only once");

    await Appointment.updateOne({ _id: appt._id }, { date: moment().subtract(1, "day").format("YYYY-MM-DD HH:mm") });
    assert.equal((await set()).success, true);
    const body = { appointmentId: appt._id, summary: "Healthy", prescription: "-", followUp: "6 months" };
    assert.equal((await post("/api/doctor/visitsummary", { token: smith, body })).success, true);
    const mine = (await get("/api/user/getuserappointments", { token: john })).data.find((a) => a._id === appt._id);
    assert.equal(mine.visit.summary, "Healthy");
  });

  await t.test("notifications: mark read and delete", async () => {
    const read = await post("/api/user/getallnotification", { token: john });
    assert.equal(read.data.notification.length, 0);
    assert.ok(read.data.seennotification.length > 0);
    const del = await post("/api/user/deleteallnotification", { token: john });
    assert.equal(del.data.seennotification.length, 0);
  });

  await t.test("patient profile and doctor schedule", async () => {
    const body = { fullName: "John D", phone: "081234567890", medical: { bloodType: "O" }, type: "admin" };
    const r = await post("/api/user/updateprofile", { token: john, body });
    assert.equal(r.data.medical.bloodType, "O");
    assert.equal(r.data.type, "user");
    const off = await post("/api/doctor/updateprofile", { token: smith, body: { daysOff: [date], status: "pending" } });
    assert.equal(off.data.status, "approved");
    assert.equal((await get(`/api/user/getslots?doctorId=${doctorId}&date=${date}`, { token: john })).data.length, 0);
    await post("/api/doctor/updateprofile", { token: smith, body: { daysOff: [] } });
  });

  await t.test("support and admin privacy", async () => {
    await post("/api/user/support", { token: john, body: { subject: "Question", message: "Hello" } });
    const ticket = (await get("/api/admin/tickets", { token: admin })).data[0];
    assert.equal((await post("/api/admin/replyticket", { token: admin, body: { ticketId: ticket._id, reply: "Noted" } })).success, true);
    assert.equal((await get("/api/user/support", { token: john })).data[0].status, "resolved");
    const users = (await get("/api/admin/getallusers", { token: admin })).data;
    assert.ok(users.every((u) => !u.medical && !u.password && !u.documents));
    assert.ok((await get("/api/admin/getallAppointmentsAdmin", { token: admin })).data.every((a) => !a.visit));
  });

  await t.test("rejecting a doctor cancels upcoming visits; blocking closes access", async () => {
    const f = new FormData();
    f.append("doctorId", doctorId);
    f.append("date", `${date} 11:00`);
    const booked = await post("/api/user/getappointment", { token: jane, form: f });
    assert.equal(booked.status, 201);
    assert.equal((await post("/api/admin/getreject", { token: admin, body: { doctorId } })).success, true);
    const a = (await get("/api/user/getuserappointments", { token: jane })).data.find((x) => x._id === booked.data._id);
    assert.equal(a.status, "cancelled");
    assert.equal((await get("/api/user/getalldoctorsu", { token: john })).data.length, 0);

    const id = (await get("/api/admin/getallusers", { token: admin })).data.find((u) => u.email === "jane@t.test")._id;
    await post("/api/admin/blockuser", { token: admin, body: { userid: id, blocked: true } });
    assert.equal((await post("/api/user/getuserdata", { token: jane })).status, 401);
  });
});
