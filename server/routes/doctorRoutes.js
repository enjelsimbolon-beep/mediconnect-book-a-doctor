const express = require("express");
const c = require("../controllers/doctorC");
const authMiddleware = require("../middlewares/authMiddleware");
const allow = require("../middlewares/roleMiddleware");
const { asyncHandler: h } = require("../utils/httpError");

const router = express.Router();

router.use(authMiddleware, allow("doctor"));

router.get("/profile", h(c.getProfileController));
router.post("/updateprofile", h(c.updateDoctorProfileController));
router.get("/getdoctorappointments", h(c.getAllDoctorAppointmentsController));
router.post("/handlestatus", h(c.handleStatusController));
router.post("/visitsummary", h(c.visitSummaryController));
router.get("/patientrecord", h(c.patientRecordController));
router.get("/getdocumentdownload", h(c.documentDownloadController));

module.exports = router;
