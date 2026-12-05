const factory = require("./handlerFactors");

const couponModel = require("../models/couponModel");

exports.getCoupons = factory.getAll(couponModel);

// Get specific Coupon
exports.getCoupon = factory.getOne(couponModel);

// Update specific Coupon
exports.updateCoupon = factory.updateOne(couponModel);

// Delete specific Coupon
exports.deleteCoupon = factory.deleteOne(couponModel);

exports.createCoupon = factory.createOne(couponModel);
