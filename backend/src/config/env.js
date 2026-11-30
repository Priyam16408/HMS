import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/hospital_management"),
  JWT_SECRET: z.string().min(32).default("development-only-secret-that-must-be-at-least-32-characters"),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*(s|m|h|d)$/).default("8h"),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  FRONTEND_URL: z.string().url().default("http://localhost:5173"),
  UPLOAD_DIR: z.string().default("uploads/private"),
  SMTP_URL: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
  MAIL_FROM: z.preprocess((value) => value === "" ? undefined : value, z.string().email().optional()),
  BOOTSTRAP_HOSPITAL_NAME: z.string().trim().min(1).max(160).default("Demo Hospital"),
  BOOTSTRAP_HOSPITAL_CODE: z.string().regex(/^[A-Za-z0-9_-]{2,24}$/).default("DEMO"),
  BOOTSTRAP_ADMIN_EMAIL: z.preprocess((value) => value === "" ? undefined : value, z.string().email().optional()),
  BOOTSTRAP_ADMIN_PASSWORD: z.preprocess((value) => value === "" ? undefined : value,
    z.string().min(12).max(72).refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Bootstrap password must not exceed 72 UTF-8 bytes"
    ).optional()),
  BOOTSTRAP_ADMIN_FIRST_NAME: z.string().default("System"),
  BOOTSTRAP_ADMIN_LAST_NAME: z.string().default("Administrator")
}).superRefine((value, context) => {
  if (value.NODE_ENV === "production") {
    if (!process.env.JWT_SECRET) {
      context.addIssue({ code: "custom", path: ["JWT_SECRET"], message: "JWT_SECRET must be explicitly configured in production" });
    }
    if (!value.COOKIE_SECURE) {
      context.addIssue({ code: "custom", path: ["COOKIE_SECURE"], message: "COOKIE_SECURE must be true in production" });
    }
    if (!value.FRONTEND_URL.startsWith("https://")) {
      context.addIssue({ code: "custom", path: ["FRONTEND_URL"], message: "FRONTEND_URL must use HTTPS in production" });
    }
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  mongoUri: parsed.data.MONGODB_URI,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtExpiresIn: parsed.data.JWT_EXPIRES_IN,
  cookieSecure: parsed.data.COOKIE_SECURE,
  frontendUrl: parsed.data.FRONTEND_URL,
  uploadDir: parsed.data.UPLOAD_DIR,
  smtpUrl: parsed.data.SMTP_URL,
  mailFrom: parsed.data.MAIL_FROM,
  bootstrapHospitalName: parsed.data.BOOTSTRAP_HOSPITAL_NAME,
  bootstrapHospitalCode: parsed.data.BOOTSTRAP_HOSPITAL_CODE,
  bootstrapAdminEmail: parsed.data.BOOTSTRAP_ADMIN_EMAIL,
  bootstrapAdminPassword: parsed.data.BOOTSTRAP_ADMIN_PASSWORD,
  bootstrapAdminFirstName: parsed.data.BOOTSTRAP_ADMIN_FIRST_NAME,
  bootstrapAdminLastName: parsed.data.BOOTSTRAP_ADMIN_LAST_NAME
};
