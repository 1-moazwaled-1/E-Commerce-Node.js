const { v4: uuidv4 } = require("uuid");
const sharp = require("sharp");
const factory = require("./handlerFactors");
const asyncHandler = require("express-async-handler");

const CategoryModel = require("../models/categoryModel");
const {
  uploadSingleImage,
} = require("../middlewares/uploadSingleImageMiddleware");

exports.uploadCategoryImage = uploadSingleImage("image");

exports.resizeImage = asyncHandler(async (req, res, next) => {
  const filename = `category-${uuidv4()}-${Date.now()}.jpeg`;
  if (req.file) {
    await sharp(req.file.buffer)
      .resize(600, 600)
      .toFormat("jpeg")
      .jpeg({ quality: 90 })
      .toFile(`uploads/categories/${filename}`);
    // Save Image Into Our Db
    req.body.image = filename;
  }
  next();
});

exports.getCategories = factory.getAll(CategoryModel);

// Get specific category
exports.getCategory = factory.getOne(CategoryModel);

// Update specific category
exports.updateCategory = factory.updateOne(CategoryModel);

// Delete specific category
exports.deleteCategory = factory.deleteOne(CategoryModel);

exports.createCategory = factory.createOne(CategoryModel);
