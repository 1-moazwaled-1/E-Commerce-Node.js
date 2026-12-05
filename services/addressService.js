const asyncHandler = require("express-async-handler");
const userModel = require("../models/userModel");

exports.addAddress = asyncHandler(async (req, res, next) => {
  const user = await userModel.findOneAndUpdate(
    req.user._id,
    {
      $addToSet: { addresses: req.body },
    },
    { new: true },
  );
  if (!user) {
    return res.status(404).json({
      status: "Fail",
      message: "User not found",
    });
  }
  res.status(200).json({
    status: "Success",
    message: "Address Added Done",
    data: user.addresses,
  });
});
exports.deleteAddress = asyncHandler(async (req, res, next) => {
  const addressId = req.params.addresses || req.params.addressId;

  const user = await userModel.findOneAndUpdate(
    req.user._id,
    {
      $pull: { addresses: { _id: addressId } },
    },
    { new: true },
  );
  if (!user) {
    return res.status(404).json({
      status: "Fail",
      message: "User not found",
    });
  }

  res.status(200).json({
    status: "Success",
    message: "Address Deleted Done",
    data: user.addresses,
  });
});

exports.getLoggedUserAdress = asyncHandler(async (req, res, next) => {
  const user = await userModel.findById(req.user._id).populate("addresses");

  res.status(200).json({
    status: "Success",
    results: user.addresses.length,
    data: user.addresses,
  });
});
