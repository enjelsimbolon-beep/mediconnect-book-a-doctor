const jwt = require("jsonwebtoken");
const userSchema = require("../schemas/userModel");

// Checks the JWT. Identity always comes from the token, never from the request body.
module.exports = async (req, res, next) => {
  try {
    const header = req.headers["authorization"];
    if (!header) {
      return res.status(401).send({ message: "Authorization header missing", success: false });
    }
    let decoded;
    try {
      decoded = jwt.verify(header.split(" ")[1], process.env.JWT_KEY);
    } catch {
      return res.status(401).send({ message: "Token is not valid", success: false });
    }
    const user = await userSchema.findById(decoded.id);
    if (!user) return res.status(401).send({ message: "User not found", success: false });
    if (user.isBlocked) {
      return res.status(401).send({ message: "Your account has been blocked", success: false });
    }
    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    next(error);
  }
};
