const path = require("path");

const express = require("express");
const cors = require("cors");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const { doubleCsrf } = require("csrf-csrf");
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

const isProduction = process.env.NODE_ENV === "production";

app.use(
  cors({
    origin: true,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization", "x-csrf-token"],
  }),
);
app.options(/(.*)/, cors());

app.use(compression());

// Checkout webhook (kept outside rate limiters and CSRF so Stripe events are never throttled)
app.post(
  "/webhook-checkout",
  express.raw({ type: "application/json" }),
  webhookCheckout,
);

// MiddleWares
app.use(morgan("dev"));
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser(process.env.SECRET_KEY));
app.use(express.static(path.join(__dirname, "uploads")));
app.set("query parser", "extended");

const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => process.env.SECRET_KEY,
  getSessionIdentifier: (req) =>
    req.headers["authorization"] || req.ip || "anonymous-session",
  getCsrfTokenFromRequest: (req) => req.headers["x-csrf-token"],
  cookieName: "x-csrf-token",
  cookieOptions: {
    httpOnly: false,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    secure: isProduction,
  },
  size: 64,
  ignoredMethods: ["GET", "HEAD", "OPTIONS"],
});

// Endpoint for frontend to fetch CSRF token
app.get("/api/v1/csrf-token", (req, res) => {
  const csrfToken = generateCsrfToken(req, res);
  res.json({ csrfToken });
});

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

// CSRF protection on state-changing API routes
app.use("/api/v1", doubleCsrfProtection);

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
