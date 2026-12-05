const express = require("express");

const {
  createOrder,
  findAllOrders,
  filterOrderForLoggedUser,
  findSpecificOrder,
  updateOrderToPaid,
  updateOrderToDelivered,
  checkoutSession,
} = require("../services/orderService");

const authService = require("../services/authService.js");

const router = express.Router();

router.use(authService.protect);

router.route("/:cartId").post(authService.allowedTo("user"), createOrder);

router
  .route("/")
  .get(
    authService.allowedTo("user", "admin", "manager"),
    filterOrderForLoggedUser,
    findAllOrders,
  );

router.get("/:id", findSpecificOrder);

router.put(
  "/:id/pay",
  authService.allowedTo("admin", "manager"),
  updateOrderToPaid,
);
router.put(
  "/:id/deliver",
  authService.allowedTo("admin", "manager"),
  updateOrderToDelivered,
);
router.get(
  "/checkout-session/:cartId",
  authService.allowedTo("user"),
  checkoutSession,
);
module.exports = router;
