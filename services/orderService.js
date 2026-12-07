const stripe = require("stripe")(process.env.SECRET_KEY_STRIPE);
const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/apiError");
const factory = require("./handlerFactors");
const calcOrderPrices = require("../utils/calcOrderPrices");

const productModel = require("../models/prodectModel");
const cartModel = require("../models/cartModel");
const userModel = require("../models/userModel");
const orderModel = require("../models/orderModel");

// Helper: validate cart & verify ownership
const getValidatedCartForUser = async (cartId, userId, next) => {
  const cart = await cartModel.findById(cartId);
  if (!cart) {
    next(new ApiError(`There is no cart for this id: ${cartId}`, 404));
    return null;
  }

  if (cart.user.toString() !== userId.toString()) {
    next(new ApiError("You are not allowed to access this cart", 403));
    return null;
  }

  if (!cart.cartItems || cart.cartItems.length === 0) {
    next(new ApiError("There are no items in the cart", 400));
    return null;
  }

  return cart;
};

// Helper: decrement stock, increment sold & clear cart
const finalizeOrderInventoryAndCart = async (order, cartItems, cartId) => {
  if (!order || !cartItems || cartItems.length === 0) return;

  const bulkOption = cartItems.map((item) => ({
    updateOne: {
      filter: { _id: item.product },
      update: { $inc: { quantity: -item.quantity, sold: item.quantity } },
    },
  }));

  await productModel.bulkWrite(bulkOption, {});
  await cartModel.findByIdAndDelete(cartId);
};

exports.createOrder = asyncHandler(async (req, res, next) => {
  const cart = await getValidatedCartForUser(
    req.params.cartId,
    req.user._id,
    next,
  );
  if (!cart) return;

  const city = req.body.shippingAddress?.city || "";
  const { taxPrice, shippingPrice, totalOrderPrice } = await calcOrderPrices(
    cart,
    city,
  );

  // 3) Create order with default paymentMethodType "cash"
  const order = await orderModel.create({
    user: req.user._id,
    cartItems: cart.cartItems,
    taxPrice,
    shippingPrice,
    totalOrderPrice,
    shippingAddress: req.body.shippingAddress,
  });

  // 4 & 5) Update product stock/sold & clear cart
  await finalizeOrderInventoryAndCart(order, cart.cartItems, req.params.cartId);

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
      new ApiError(`There is no order with this id: ${req.params.id}`, 404),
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
      new ApiError(`There is no order with this id: ${req.params.id}`, 404),
    );
  }

  order.isDelivered = true;
  order.deliveredAt = Date.now();
  const updatedOrder = await order.save();

  res.status(200).json({ status: "Success", data: updatedOrder });
});

exports.checkoutSession = asyncHandler(async (req, res, next) => {
  const cart = await getValidatedCartForUser(
    req.params.cartId,
    req.user._id,
    next,
  );
  if (!cart) return;

  const city = req.body.shippingAddress?.city || "";
  const { itemsPrice, taxPrice, shippingPrice, totalOrderPrice } =
    await calcOrderPrices(cart, city);

  const line_items = [
    {
      price_data: {
        currency: "egp",
        unit_amount: Math.round(itemsPrice * 100),
        product_data: {
          name: `Order Items (${cart.cartItems.length} items)`,
        },
      },
      quantity: 1,
    },
  ];

  if (taxPrice > 0) {
    line_items.push({
      price_data: {
        currency: "egp",
        unit_amount: Math.round(taxPrice * 100),
        product_data: { name: "VAT / Tax" },
      },
      quantity: 1,
    });
  }

  if (shippingPrice > 0) {
    line_items.push({
      price_data: {
        currency: "egp",
        unit_amount: Math.round(shippingPrice * 100),
        product_data: { name: `Shipping (${city || "Standard"})` },
      },
      quantity: 1,
    });
  }

  const clientBaseUrl = `${req.protocol}://${req.get("host")}`;

  const session = await stripe.checkout.sessions.create({
    allowed_payment_method_types: ["card"],
    line_items,
    mode: "payment",
    success_url: `${clientBaseUrl}/orders`,
    cancel_url: `${clientBaseUrl}/cart`,
    customer_email: req.user.email,
    client_reference_id: req.params.cartId,
    metadata: {
      address: req.body.shippingAddress?.details || "",
      phone: req.body.shippingAddress?.phone || "",
      city: req.body.shippingAddress?.city || "",
      taxPrice: String(taxPrice),
      shippingPrice: String(shippingPrice),
    },
  });

  res.status(200).json({
    status: "Success",
    breakdown: { itemsPrice, taxPrice, shippingPrice, totalOrderPrice },
    session,
  });
});

const createCardOrder = async (session) => {
  // Prevent duplicate orders if Stripe retries the same event
  const existingOrder = await orderModel.findOne({
    stripeSessionId: session.id,
  });
  if (existingOrder) return;

  const cartId = session.client_reference_id;
  const { address, phone, city, taxPrice, shippingPrice } =
    session.metadata || {};

  const cart = await cartModel.findById(cartId);
  const user = await userModel.findOne({ email: session.customer_email });
  if (!cart || !user) return;

  const order = await orderModel.create({
    user: user._id,
    cartItems: cart.cartItems,
    shippingAddress: {
      details: address || "",
      phone: phone || "",
      city: city || "",
    },
    taxPrice: Number(taxPrice || 0),
    shippingPrice: Number(shippingPrice || 0),
    totalOrderPrice: session.amount_total ? session.amount_total / 100 : 0,
    isPaid: true,
    paidAt: Date.now(),
    paymentMethodType: "card",
    stripeSessionId: session.id,
  });

  await finalizeOrderInventoryAndCart(order, cart.cartItems, cartId);
};

exports.webhookCheckout = asyncHandler(async (req, res, next) => {
  const sig = req.headers["stripe-signature"];

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    await createCardOrder(event.data.object);
  }

  res.status(200).json({ received: true });
});
