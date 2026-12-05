const subCategoryModel = require("../models/subCategoryModel");
const factory = require("./handlerFactors");

exports.setCategoryIdToBody = (req, res, next) => {
  if (!req.body.category) req.body.category = req.params.categoryId;
  next();
};

exports.createFilterObject = (req, res, next) => {
  let filterObject = {};
  if (req.params.categoryId) filterObject = { category: req.params.categoryId };
  req.filterObject = filterObject;
  next();
};

// Create category
exports.createSubCategory = factory.createOne(subCategoryModel);

// Get All category
exports.getsubCategories = factory.getAll(subCategoryModel);

// Get specific category
exports.getsubCategory = factory.getOne(subCategoryModel);

// Update specific category
exports.updateSubCategory = factory.updateOne(subCategoryModel);

// Delete specific category
exports.deleteSubCategory = factory.deleteOne(subCategoryModel);
