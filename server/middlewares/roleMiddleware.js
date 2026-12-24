// Role-based Access Control (RBAC): user / doctor / admin
const roleOf = (user) => (user.type === "admin" ? "admin" : user.isdoctor ? "doctor" : "user");

module.exports = (...allowed) => (req, res, next) => {
  if (!allowed.includes(roleOf(req.user))) {
    return res.status(403).send({ message: "You do not have access to this", success: false });
  }
  next();
};
