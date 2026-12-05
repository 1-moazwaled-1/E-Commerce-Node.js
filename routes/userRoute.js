const express = require("express");
const {
  getUserValidator,
  createUserValidator,
  updateUserValidator,
  deleteUserValidator,
  changeUserPassowrdVaildator,
  updateLoggedUserValidator,
} = require("../utils/validators/userValidator.js");
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  createUser,
  uploadUserImage,
  resizeImage,
  changeUserPassword,
  gotLoggedUserData,
  updateLoggedUserPassword,
  updateLoggedUserData,
  deleteLoggedUserActive,
} = require("../services/userService");

const authService = require("../services/authService.js");

const router = express.Router();

router.use(authService.protect);

//User
router.get("/getMe", gotLoggedUserData, getUser);
router.put("/changeMyPassword", updateLoggedUserPassword);
router.put("/updateMe", updateLoggedUserValidator, updateLoggedUserData);
router.delete("/deleteMe", deleteLoggedUserActive);

// Admin
router.use(authService.allowedTo("admin"));
router.put(
  "/changePassword/:id",
  changeUserPassowrdVaildator,
  changeUserPassword,
);

router
  .route("/")
  .get(getUsers)
  .post(uploadUserImage, resizeImage, createUserValidator, createUser);
router
  .route("/:id")
  .get(getUserValidator, getUser)
  .put(uploadUserImage, resizeImage, updateUserValidator, updateUser)
  .delete(deleteUserValidator, deleteUser);
module.exports = router;
