const express = require("express");

const {
  addProductToCart,
  getLoggedUserCart,
  removeSpesificItem,
  clearCart,
  updateCartItemQuantity,
  applyCoupon,
} = require("../services/cartService.js");

const authService = require("../services/authService.js");

const router = express.Router();

router.use(authService.protect, authService.allowedTo("user"));

router
  .route("/")
  .post(addProductToCart)
  .get(getLoggedUserCart)
  .delete(clearCart);

router.put("/applyCoupon", applyCoupon);
router.route("/:itemId").put(updateCartItemQuantity).delete(removeSpesificItem);

module.exports = router;
