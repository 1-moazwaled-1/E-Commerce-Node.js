const express = require("express");
const {
  getStoreSettings,
  updateStoreSettings,
} = require("../services/storeSettingService");
const authService = require("../services/authService");

const router = express.Router();

router
  .route("/")
  .get(getStoreSettings)
  .put(
    authService.protect,
    authService.allowedTo("admin", "manager"),
    updateStoreSettings,
  );

module.exports = router;
