const stripe = require("stripe")(process.env.SECRET_KEY_STRIPE);
const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/apiError");
const factory = require("./handlerFactors");

const productModel = require("../models/prodectModel");
const cartModel = require("../models/cartModel");
const orderModel = require("../models/orderModel");

exports.createOrder = asyncHandler(async (req, res, next) => {
  // App settings
  const taxPrice = 0;
  const shippingPrice = 0;

  // 1) Get Cart depend on cartId
  const cart = await cartModel.findById(req.params.cartId);
  if (!cart) {
    return next(
      new ApiError(`There is no cart for this id :${req.params.cartId}`, 404),
    );
  }

  // Verify cart belongs to logged-in user
  if (cart.user.toString() !== req.user._id.toString()) {
    return next(new ApiError("You are not allowed to access this cart", 403));
  }

  // Prevent creating order from an empty cart
  if (!cart.cartItems || cart.cartItems.length === 0) {
    return next(new ApiError("There are no items in the cart", 400));
  }

  // 2) Get order price depend on cart price (check if coupon applied)
  const orderPrice =
    cart.totalCartPriceAfterDiscount ?? cart.totalCartPrice ?? 0;
  const totalOrderPrice = orderPrice + taxPrice + shippingPrice;

  // 3) Create order with default paymentMethodType "cash"
  const order = await orderModel.create({
    user: req.user._id,
    cartItems: cart.cartItems,
    taxPrice,
    shippingPrice,
    totalOrderPrice,
    shippingAddress: req.body.shippingAddress,
  });

  // 4) After creating order, decrement product quantity & increment product sold
  if (order && cart.cartItems.length > 0) {
    const bulkOption = cart.cartItems.map((item) => ({
      updateOne: {
        filter: { _id: item.product },
        update: { $inc: { quantity: -item.quantity, sold: item.quantity } },
      },
    }));
    await productModel.bulkWrite(bulkOption, {});

    // 5) Clear cart depend on cartId
    await cartModel.findByIdAndDelete(req.params.cartId);
  }

  res.status(201).json({ status: "Success", data: order });
});

exports.filterOrderForLoggedUser = asyncHandler(async (req, res, next) => {
  if (req.user.role === "user") req.filterObject = { user: req.user._id };
  next();
});

exports.findAllOrders = factory.getAll(orderModel);

exports.findSpecificOrder = factory.getOne(orderModel);

exports.updateOrderToPaid = asyncHandler(async (req, res, next) => {
  const order = await orderModel.findById(req.params.id);
  if (!order) {
    return next(
      new ApiError(`There Is such a order with this id: ${req.params.id}`),
    );
  }

  order.isPaid = true;
  order.paidAt = Date.now();
  const updatedOrder = await order.save();

  res.status(200).json({ status: "Success", data: updatedOrder });
});

exports.updateOrderToDelivered = asyncHandler(async (req, res, next) => {
  const order = await orderModel.findById(req.params.id);
  if (!order) {
    return next(
      new ApiError(`There Is such a order with this id: ${req.params.id}`),
    );
  }

  order.isDelivered = true;
  order.deliveredAt = Date.now();
  const updatedOrder = await order.save();

  res.status(200).json({ status: "Success", data: updatedOrder });
});

exports.checkoutSession = asyncHandler(async (req, res, next) => {
  // App settings
  const taxPrice = 0;
  const shippingPrice = 0;

  // 1) Get Cart depend on cartId
  const cart = await cartModel.findById(req.params.cartId);
  if (!cart) {
    return next(
      new ApiError(`There is no cart for this id :${req.params.cartId}`, 404),
    );
  }

  // Verify cart belongs to logged-in user
  if (cart.user.toString() !== req.user._id.toString()) {
    return next(new ApiError("You are not allowed to access this cart", 403));
  }

  // Prevent creating order from an empty cart
  if (!cart.cartItems || cart.cartItems.length === 0) {
    return next(new ApiError("There are no items in the cart", 400));
  }

  // 2) Get order price depend on cart price (check if coupon applied)
  const orderPrice =
    cart.totalCartPriceAfterDiscount ?? cart.totalCartPrice ?? 0;
  const totalOrderPrice = orderPrice + taxPrice + shippingPrice;

  // 3) Get chekout Session
  const session = await stripe.checkout.sessions.create({
    allowed_payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "egp",
          unit_amount: Math.round(totalOrderPrice * 100),
          product_data: {
            name: `Order By ${req.user.name}`,
          },
        },
        quantity: 1,
      },
    ],
    mode: "payment",
    success_url: `${req.protocol}://${req.get("host")}/orders`,
    cancel_url: `${req.protocol}://${req.get("host")}/cart`,
    customer_email: req.user.email,
    client_reference_id: req.params.cartId,
    metadata: {
      address: req.body.shippingAddress?.details || "",
      phone: req.body.shippingAddress?.phone || "",
      city: req.body.shippingAddress?.city || "",
    },
  });

  res.status(200).json({ status: "Success", session });
});
