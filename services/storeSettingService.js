const asyncHandler = require("express-async-handler");
const StoreSetting = require("../models/storeSettingModel");

// @desc    Get store settings (tax & shipping)
// @route   GET /api/v1/settings
// @access  Public (عشان الـ Frontend يعرض للعميل سعر الشحن والضريبة قبل الدفع)
exports.getStoreSettings = asyncHandler(async (req, res, next) => {
  let settings = await StoreSetting.findOne();

  if (!settings) {
    settings = await StoreSetting.create({});
  }

  res.status(200).json({ status: "Success", data: settings });
});

// @desc    Update store settings
// @route   PUT /api/v1/settings
// @access  Protected/Admin
exports.updateStoreSettings = asyncHandler(async (req, res, next) => {
  const {
    taxRate,
    taxIncluded,
    defaultShippingPrice,
    freeShippingThreshold,
    shippingZones,
  } = req.body;

  let settings = await StoreSetting.findOne();
  if (!settings) {
    settings = new StoreSetting();
  }

  if (taxRate !== undefined) settings.taxRate = taxRate;
  if (taxIncluded !== undefined) settings.taxIncluded = taxIncluded;
  if (defaultShippingPrice !== undefined)
    settings.defaultShippingPrice = defaultShippingPrice;
  if (freeShippingThreshold !== undefined)
    settings.freeShippingThreshold = freeShippingThreshold;
  if (shippingZones !== undefined) settings.shippingZones = shippingZones;

  await settings.save();

  res.status(200).json({ status: "Success", data: settings });
});
