import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import healthRoutes from "./routes/healthRoutes.js";
import { errorHandler, notFound } from "./middlewares/errorMiddleware.js";
import { requestId } from "./middlewares/requestIdMiddleware.js";
import { isTrustedOrigin, requireTrustedOrigin } from "./middlewares/originMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.nodeEnv === "production" ? 1 : false);
  app.use(requestId);
  app.use(helmet());
  app.use(cors({
    origin: (origin, callback) => callback(null, origin && isTrustedOrigin(origin) ? origin : false),
    credentials: true
  }));
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));
  app.use(cookieParser());
  app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));
  app.use("/api", requireTrustedOrigin);

  app.get("/", (req, res) => {
    res.json({ success: true, data: { name: "Hospital Management System API" } });
  });
  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/roles", roleRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/patients", patientRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
