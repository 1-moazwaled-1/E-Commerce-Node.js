const path = require("path");

const express = require("express");
const cors = require("cors");
const compression = require("compression");
const dotenv = require("dotenv");
dotenv.config({ path: path.join(__dirname, "../e-commerce-node.js/.env") });
const morgan = require("morgan");

const dbConnection = require("./config/database");

const mountRoutes = require("./routes");
const { webhookCheckout } = require("./services/orderService");

const ApiError = require("./utils/apiError");
const globalError = require("./middlewares/errorMiddleware");

// Database
dbConnection();

// express app
const app = express();

app.use(cors());
app.options(/(.*)/, cors());

app.use(compression());

// Checkout webhook
app.post(
  "/webhook-checkout",
  express.raw({ type: "application/json" }),
  webhookCheckout,
);

// MiddleWares
app.use(morgan("dev"));
app.use(express.json());
app.use(express.static(path.join(__dirname, "uploads")));
app.set("query parser", "extended");

// Mount Routs
mountRoutes(app);

app.all(/(.*)/, (req, res, next) => {
  next(new ApiError(`Can't Find This Route: ${req.originalUrl}`, 400));
});

// Global error handling middleware
app.use(globalError);

const PORT = process.env.PORT || 8000;
const server = app.listen(PORT, () => {
  console.log(`app running on port ${PORT}`);
});
// Handle Rejections OutSide Exprees
process.on("unhandledRejection", (err) => {
  console.error(`unhandledRejection Errors: ${err.name} | ${err.message}`);
  server.close(() => {
    console.error(`Shutting down....`);
    process.exit(1);
  });
});
