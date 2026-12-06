const mongoose = require("mongoose");

const shippingZoneSchema = new mongoose.Schema(
  {
    city: { type: String, required: true, trim: true, lowercase: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const storeSettingSchema = new mongoose.Schema(
  {
    taxRate: { type: Number, default: 0, min: 0 },
    taxIncluded: { type: Boolean, default: false },
    defaultShippingPrice: { type: Number, default: 0, min: 0 },
    freeShippingThreshold: { type: Number, default: 0, min: 0 },
    shippingZones: [shippingZoneSchema],
  },
  { timestamps: true },
);

module.exports = mongoose.model("StoreSetting", storeSettingSchema);
