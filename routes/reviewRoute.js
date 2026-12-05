const express = require("express");
const {
  createReviewValidator,
  updateReviewValidator,
  deleteReviewValidator,
} = require("../utils/validators/reviewValidator.js");
const {
  getReviews,
  getReview,
  updateReview,
  deleteReview,
  createReview,
  createFilterObject,
  setProductAndUserIdToBody,
} = require("../services/reviewService.js");

const authService = require("../services/authService.js");

const router = express.Router({ mergeParams: true });

router
  .route("/")
  .get(createFilterObject, getReviews)
  .post(
    authService.protect,
    authService.allowedTo("user"),
    setProductAndUserIdToBody,
    createReviewValidator,
    createReview,
  );
router
  .route("/:id")
  .get(getReview)
  .put(
    authService.protect,
    authService.allowedTo("user"),
    updateReviewValidator,
    updateReview,
  )
  .delete(
    authService.protect,
    authService.allowedTo("admin", "manager", "user"),
    deleteReviewValidator,
    deleteReview,
  );
module.exports = router;
