import { z } from "zod";

const hospitalCode = z.string().trim().min(2).max(24).transform((value) => value.toUpperCase());
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const name = z.string().trim().min(1).max(80);
const password = z.string().min(12).max(72).refine(
  (value) => Buffer.byteLength(value, "utf8") <= 72,
  "Password must not exceed 72 UTF-8 bytes"
);

export const registerHospitalSchema = z.object({
  hospitalName: z.string().trim().min(1).max(160),
  hospitalCode: z.string().trim().min(2).max(24)
    .regex(/^[A-Za-z0-9_-]+$/, "Hospital code may only contain letters, numbers, hyphens, and underscores")
    .transform((value) => value.toUpperCase()),
  firstName: name,
  lastName: name,
  email,
  phone: z.string().trim().max(30).optional().default(""),
  password
});

export const loginSchema = z.object({
  hospitalCode,
  email,
  password: z.string().min(1).max(72).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must not exceed 72 UTF-8 bytes"
  )
});

export const forgotPasswordSchema = z.object({ hospitalCode, email });

export const resetPasswordSchema = z.object({
  token: z.string().min(32).max(256),
  password
});
