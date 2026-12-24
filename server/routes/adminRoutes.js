const express = require("express");
const c = require("../controllers/adminC");
const authMiddleware = require("../middlewares/authMiddleware");
const allow = require("../middlewares/roleMiddleware");
const { asyncHandler: h } = require("../utils/httpError");

const router = express.Router();

router.use(authMiddleware, allow("admin"));

router.get("/getallusers", h(c.getAllUsersControllers));
router.get("/getalldoctors", h(c.getAllDoctorsControllers));
router.post("/getapprove", h(c.getStatusApproveController));
router.post("/getreject", h(c.getStatusRejectController));
router.get("/getallAppointmentsAdmin", h(c.displayAllAppointmentController));
router.post("/blockuser", h(c.blockUserController));
router.get("/tickets", h(c.getTicketsController));
router.post("/replyticket", h(c.replyTicketController));

module.exports = router;
