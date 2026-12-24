const express = require("express");
const rateLimit = require("express-rate-limit");
const c = require("../controllers/userC");
const authMiddleware = require("../middlewares/authMiddleware");
const allow = require("../middlewares/roleMiddleware");
const upload = require("../middlewares/upload");
const { asyncHandler: h } = require("../utils/httpError");

const router = express.Router();

// At most 20 failed attempts per 15 minutes, to slow down password guessing
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts, please try again in 15 minutes", success: false },
});

router.get("/config", h(c.configController));
router.post("/register", limiter, h(c.registerController));
router.post("/login", limiter, h(c.loginController));

// Every endpoint below requires login
router.use(authMiddleware);

router.post("/getuserdata", h(c.authController));
router.post("/updateprofile", h(c.updateProfileController));
router.post("/registerdoc", allow("user"), h(c.docController));
router.get("/getalldoctorsu", h(c.getAllDoctorsControllers));
router.get("/getslots", h(c.getSlotsController));
router.post("/getappointment", allow("user"), upload.single("image"), h(c.appointmentController));
router.get("/getuserappointments", h(c.getAllUserAppointments));
router.post("/cancelappointment", h(c.cancelAppointmentController));
router.post("/rescheduleappointment", h(c.rescheduleAppointmentController));
router.post("/getallnotification", h(c.getallnotificationController));
router.post("/deleteallnotification", h(c.deleteallnotificationController));
router.get("/getDocsforuser", h(c.getDocsController));
router.post("/adddocs", upload.single("image"), h(c.addDocController));
router.get("/getdocumentdownload", h(c.downloadDocController));
router.post("/support", h(c.createTicketController));
router.get("/support", h(c.getTicketsController));

module.exports = router;
