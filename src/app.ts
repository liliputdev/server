
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./config/auth.js";
import connectDB from "./config/db.js";
import { requireAuth, requireRole } from "./middlewares/auth.middleware.js";

import paymentRoutes, {
  handleStripeWebhook,
} from "./routes/payment.routes.js";

import adminRoutes from "./routes/admin.routes.js";
import userRoutes from "./routes/user.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import serviceRoutes from "./routes/service.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import healthRoutes from "./routes/health.routes.js";
import uploadRoutes from "./routes/upload.routes.js";

const app = express();

// ==========================================
// SECURITY
// ==========================================

app.use(helmet());

const allowedOrigins = [
  "http://localhost:3000",
  "https://salonbook-kohl.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// ==========================================
// AUTHENTICATION
// ==========================================

app.get("/api/me", requireAuth, (_req, res) => {
  res.json({
    success: true,
    user: res.locals.user,
  });
});

app.get(
  "/api/admin-check",
  requireAuth,
  requireRole("admin"),
  (_req, res) => {
    res.json({
      success: true,
      message: "Welcome, Admin!",
    });
  }
);

// Better Auth must be mounted before express.json().
app.all("/api/auth/*splat", toNodeHandler(auth));

// ==========================================
// STRIPE WEBHOOK
// ==========================================

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

// ==========================================
// BODY PARSERS
// ==========================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// DATABASE CONNECTION
// ==========================================

app.use(async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database middleware error:", error);

    res.status(503).json({
      success: false,
      message: "Database connection unavailable",
    });
  }
});

// ==========================================
// API ROOT
// ==========================================

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to SalonBook API",
    databaseState: mongoose.connection.readyState,
  });
});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/health", healthRoutes);
app.use("/api/users", userRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/services", serviceRoutes);

// Both image upload endpoints are registered here:
// POST /api/uploads/image
// POST /api/uploads/profile-image
app.use("/api/uploads", uploadRoutes);

app.use("/api/appointments", appointmentRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

export default app;
