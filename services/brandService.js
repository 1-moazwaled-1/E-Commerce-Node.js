const asyncHandler = require("express-async-handler");
const { v4: uuidv4 } = require("uuid");
const sharp = require("sharp");

const factory = require("./handlerFactors");
const BrandModel = require("../models/brandModel");

const {
  uploadSingleImage,
} = require("../middlewares/uploadSingleImageMiddleware");

exports.uploadBrandImage = uploadSingleImage("image");

exports.resizeImage = asyncHandler(async (req, res, next) => {
  const filename = `brand-${uuidv4()}-${Date.now()}.jpeg`;
  await sharp(req.file.buffer)
    .resize(600, 600)
    .toFormat("jpeg")
    .jpeg({ quality: 90 })
    .toFile(`uploads/brands/${filename}`);
  // Save Image Into Our Db
  req.body.image = filename;
  next();
});

exports.getBrands = factory.getAll(BrandModel);

// Get specific brand
exports.getBrand = factory.getOne(BrandModel);

// Update specific brand
exports.updateBrand = factory.updateOne(BrandModel);

// Delete specific brand
exports.deleteBrand = factory.deleteOne(BrandModel);

exports.createBrand = factory.createOne(BrandModel);
