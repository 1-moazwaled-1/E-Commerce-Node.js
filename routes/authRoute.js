const express = require("express");
const {
  signupValidator,
  loginValidator,
} = require("../utils/validators/authValidator.js");
const {
  signup,
  login,
  forgotPassword,
  verifyPassRestCode,
  resetPassword,
} = require("../services/authService.js");
const router = express.Router();

router.post("/signup", signupValidator, signup);
router.post("/login", loginValidator, login);
router.post("/forgotpassword", forgotPassword);
router.post("/verifypassrestcode", verifyPassRestCode);
router.put("/resetpassword", resetPassword);

module.exports = router;
