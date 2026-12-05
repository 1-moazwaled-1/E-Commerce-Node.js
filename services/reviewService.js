const factory = require("./handlerFactors");
const reviewModel = require("../models/reviewModel");

exports.createFilterObject = (req, res, next) => {
  let filterObject = {};
  if (req.params.productId) filterObject = { product: req.params.productId };
  req.filterObject = filterObject;
  next();
};
// Create Review
exports.createReview = factory.createOne(reviewModel);

// Get All Reviews
exports.getReviews = factory.getAll(reviewModel);

exports.setProductAndUserIdToBody = (req, res, next) => {
  if (!req.body.product) req.body.product = req.params.productId;
  if (!req.body.user) req.body.user = req.user._id;
  next();
};

// Get specific Review
exports.getReview = factory.getOne(reviewModel);

// Update specific Review
exports.updateReview = factory.updateOne(reviewModel);

// Delete specific Review
exports.deleteReview = factory.deleteOne(reviewModel);
