const path = require("path");

const express = require("express");
const cors = require("cors");
const compression = require("compression");
const dotenv = require("dotenv");
dotenv.config({ path: path.join(__dirname, "../e-commerce-node.js/.env") });
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const dbConnection = require("./config/database");

const mountRoutes = require("./routes");
const { webhookCheckout } = require("./services/orderService");

const ApiError = require("./utils/apiError");
const globalError = require("./middlewares/errorMiddleware");

// Database
dbConnection();

// express app
const app = express();

// Trust Railway reverse proxy so req.ip reflects real client IP
app.set("trust proxy", 1);

app.use(
  cors({
    origin: true,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.options(/(.*)/, cors());

app.use(compression());

// Checkout webhook (kept outside rate limiters so Stripe events are never throttled)
app.post(
  "/webhook-checkout",
  express.raw({ type: "application/json" }),
  webhookCheckout,
);

// MiddleWares
app.use(morgan("dev"));
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "uploads")));
app.set("query parser", "extended");

const createLimiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { status: "fail", message },
  });

// General rate limiter for API routes
const apiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  message: "Too many requests from this IP, please try again later.",
});

// Stricter rate limiter for authentication & password/OTP routes
const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many login or authentication attempts, please try again later.",
});

// Rate limiter for checkout session creation
const checkoutLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: "Too many checkout requests, please try again later.",
});

// Mount Routes
mountRoutes(app, { apiLimiter, authLimiter, checkoutLimiter });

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
