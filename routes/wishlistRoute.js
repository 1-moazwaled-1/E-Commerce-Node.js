const express = require("express");

const {
  addProductToWishlist,
  deleteProductFromWishlist,
  getLoggedUserWishlist,
} = require("../services/wishlist.js");

const authService = require("../services/authService.js");

const router = express.Router();

router.use(authService.protect, authService.allowedTo("user"));

router.route("/").post(addProductToWishlist).get(getLoggedUserWishlist);
router.route("/:productId").delete(deleteProductFromWishlist);

module.exports = router;
