const express = require("express");

const {
  getCoupons,
  getCoupon,
  updateCoupon,
  deleteCoupon,
  createCoupon,
} = require("../services/couponService");

const authService = require("../services/authService.js");

const router = express.Router();

router.use(authService.protect, authService.allowedTo("admin", "manager"));

router.route("/").get(getCoupons).post(createCoupon);
router.route("/:id").get(getCoupon).put(updateCoupon).delete(deleteCoupon);
module.exports = router;
