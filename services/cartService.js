const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/apiError");

const cartModel = require("../models/cartModel");
const couponModel = require("../models/couponModel");
const productModel = require("../models/prodectModel");

const calcTotalCartPrice = (cart) => {
  let totalPrice = 0;
  cart.cartItems.forEach((item) => {
    totalPrice += item.quantity * item.price;
  });
  cart.totalCartPrice = totalPrice;
  cart.set("totalCartPriceAfterDiscount", undefined);
  return totalPrice;
};

const formatCartResponse = (cart, includeDiscount = false) => {
  const cartObj = cart.toObject ? cart.toObject() : { ...cart };
  if (!includeDiscount) {
    delete cartObj.totalCartPriceAfterDiscount;
  }
  return cartObj;
};

exports.addProductToCart = asyncHandler(async (req, res, next) => {
  const { productId, color } = req.body;

  const product = await productModel.findById(productId);
  if (!product) {
    return next(new ApiError(`No product for this id: ${productId}`, 404));
  }

  let cart = await cartModel.findOne({ user: req.user._id });

  if (!cart) {
    cart = await cartModel.create({
      user: req.user._id,
      cartItems: [{ product: productId, color, price: product.price }],
    });
  } else {
    const productIndex = cart.cartItems.findIndex(
      (item) => item.product.toString() === productId && item.color === color,
    );
    if (productIndex > -1) {
      const cartItem = cart.cartItems[productIndex];
      const currentQty = Number(cartItem.quantity);
      cartItem.quantity = Number.isNaN(currentQty) ? 1 : currentQty + 1;
      cart.cartItems[productIndex] = cartItem;
    } else {
      cart.cartItems.push({
        product: productId,
        color,
        price: product.price,
      });
    }
  }

  calcTotalCartPrice(cart);
  await cart.save();

  res.status(200).json({
    status: "success",
    message: "Product added to cart successfully",
    numOfCartItems: cart.cartItems.length,
    data: formatCartResponse(cart, false),
  });
});

exports.getLoggedUserCart = asyncHandler(async (req, res, next) => {
  const cart = await cartModel.findOne({ user: req.user._id });

  if (!cart) {
    return next(
      new ApiError(`There is no cart for this user id :${req.user.id}`, 404),
    );
  }

  res.status(200).json({
    status: "Success",
    numOfCartItems: cart.cartItems.length,
    data: formatCartResponse(cart, false),
  });
});

exports.removeSpesificItem = asyncHandler(async (req, res, next) => {
  const cart = await cartModel.findOneAndUpdate(
    { user: req.user._id },
    {
      $pull: { cartItems: { _id: req.params.itemId } },
    },
    { new: true },
  );

  if (!cart) {
    return next(
      new ApiError(`There is no cart for this user id :${req.user._id}`, 404),
    );
  }

  calcTotalCartPrice(cart);
  await cart.save();

  res.status(200).json({
    status: "Success",
    numOfCartItems: cart.cartItems.length,
    data: formatCartResponse(cart, false),
  });
});

exports.clearCart = asyncHandler(async (req, res, next) => {
  await cartModel.findOneAndDelete({ user: req.user._id });
  res.status(200).send();
});

exports.updateCartItemQuantity = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;
  const { itemId } = req.params;

  const cart = await cartModel.findOne({ user: req.user._id });
  if (!cart) {
    return next(
      new ApiError(`There is no cart for this user id :${req.user._id}`, 404),
    );
  }

  const itemIndex = cart.cartItems.findIndex(
    (item) => item._id.toString() === itemId || item.id?.toString() === itemId,
  );

  if (itemIndex > -1) {
    const cartItem = cart.cartItems[itemIndex];
    cartItem.quantity = quantity;
    cart.cartItems[itemIndex] = cartItem;
  } else {
    return next(new ApiError(`There is no item for this id :${itemId}`, 404));
  }

  calcTotalCartPrice(cart);
  await cart.save();

  res.status(200).json({
    status: "Success",
    numOfCartItems: cart.cartItems.length,
    data: formatCartResponse(cart, false),
  });
});

exports.applyCoupon = asyncHandler(async (req, res, next) => {
  // 1) Get Coupon based on coupon name
  const coupon = await couponModel.findOne({
    name: req.body.coupon,
    expire: { $gt: Date.now() },
  });
  if (!coupon) {
    return next(new ApiError("Coupon is invalid or expired", 400));
  }

  // 2) Get Logged User Cart to get total price
  const cart = await cartModel.findOne({ user: req.user._id });
  if (!cart) {
    return next(
      new ApiError(`There is no cart for this user id :${req.user._id}`, 404),
    );
  }

  const totalPrice = cart.totalCartPrice;
  // 3) Calculate After Discount
  const discountValue = Number(
    ((totalPrice * coupon.discount) / 100).toFixed(2),
  );
  const totalPriceAfterDiscount = totalPrice - discountValue;
  cart.totalCartPriceAfterDiscount = totalPriceAfterDiscount;

  await cart.save();

  res.status(200).json({
    status: "Success",
    numOfCartItems: cart.cartItems.length,
    data: formatCartResponse(cart, true),
  });
});
