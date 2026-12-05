const express = require("express");

const {
  addAddress,
  deleteAddress,
  getLoggedUserAdress,
} = require("../services/addressService.js");

const authService = require("../services/authService.js");

const router = express.Router();

router.use(authService.protect, authService.allowedTo("user"));

router.route("/").post(addAddress).get(getLoggedUserAdress);
router.route("/:addressId").delete(deleteAddress);

module.exports = router;
