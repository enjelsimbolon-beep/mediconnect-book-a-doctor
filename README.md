# MediConnect – Book a Doctor App

MediConnect is a MERN web application for booking doctor appointments. Patients find approved doctors, pick a time slot that is really free, attach medical documents and manage their visits. Doctors manage requests, working hours, days off and visit summaries. Admins verify doctors and govern the platform.

Stack: React 18 (Vite) · Express.js · MongoDB (Mongoose) · JWT · bcrypt · Bootstrap · Ant Design · MUI · Axios · Moment.js

## Prerequisites

- Node.js 20.19 or newer (npm included)
- MongoDB Community Server 7 or newer, running on `mongodb://127.0.0.1:27017`
- Google Chrome or Firefox

## Run locally

Terminal 1 – backend:

```
cd server
npm install
npm run setup
npm run seed
npm start
```

Expected output: `Connected to MongoDB` and `Server is running on http://localhost:8000`.

Terminal 2 – frontend:

```
cd client
npm install
npm run dev
```

Open http://localhost:5173

No MongoDB installed? After `npm install` in the server folder, run `npm run demo` instead of the last three commands. Demo data is lost when the server stops.

On Windows, use Command Prompt (type `cmd` in a PowerShell window first). PowerShell may block `npm` scripts.

## Sample accounts

All accounts use the password `password123`.

| Role | Email |
|---|---|
| Admin | admin@mediconnect.test |
| Patient | john@mediconnect.test |
| Doctor | smith@mediconnect.test (also ratna, bima, laras, yoga) |
| Doctor applicant | dewi@mediconnect.test |

## Server scripts

| Command | Purpose |
|---|---|
| `npm run setup` | Creates `.env` with a random JWT key |
| `npm run seed` | Adds sample data |
| `npm run seed -- --reset` | DELETES the whole database, then adds sample data again (restart `npm start` afterwards) |
| `npm start` | Starts the API with automatic restart (nodemon) |
| `npm run demo` | Starts without installing MongoDB |
| `npm test` | Runs the automated API tests |

## Folder structure

```
server/
  index.js        entry point
  config/         MongoDB connection
  schemas/        Models: user, doctor, appointment, ticket
  controllers/    Controllers: userC, doctorC, adminC
  routes/         Views (routing): /api/user, /api/doctor, /api/admin
  middlewares/    token check, role check, file upload
  utils/          scheduling, notifications, cache, files
  scripts/ tests/ uploads/
client/src/
  components/common  Home, Login, Register, Notification, Support
  components/user    UserHome, FindDoctors, DoctorList, UserAppointments, ApplyDoctor, AddDocs, Profile
  components/doctor  DoctorAppointments, PatientRecord, DoctorProfile
  components/admin   AdminHome, AdminAppointments, AdminDoctors, AdminUsers, AdminSupport
  utils/             Axios client, session, formatting
```

The API can be tried in Postman by importing `MediConnect.postman_collection.json`.

## Before deploying online

- Set `ADMIN_REGISTER_CODE` in `server/.env`. When it is empty, anyone can register as an admin.
- Remove the sample accounts, use HTTPS, and update `CLIENT_URL` and `VITE_API_URL`.
- Fill in `SMTP_*` and `TWILIO_*` so email and SMS are really sent. Without them, messages are written to `server/logs/outbox.log`.
