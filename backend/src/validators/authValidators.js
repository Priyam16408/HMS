import { z } from "zod";

const hospitalCode = z.string().trim().min(2).max(24).transform((value) => value.toUpperCase());
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(12).max(72).refine(
  (value) => Buffer.byteLength(value, "utf8") <= 72,
  "Password must not exceed 72 UTF-8 bytes"
);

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
