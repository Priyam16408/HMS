import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export async function sendPasswordResetEmail({ to, token }) {
  if (!env.smtpUrl || !env.mailFrom) {
    throw new ApiError(503, "Password reset email is not configured", {
      code: "EMAIL_NOT_CONFIGURED"
    });
  }

  const transporter = nodemailer.createTransport(env.smtpUrl);
  const resetUrl = new URL("/reset-password", env.frontendUrl);
  resetUrl.searchParams.set("token", token);

  await transporter.sendMail({
    from: env.mailFrom,
    to,
    subject: "Reset your hospital management account password",
    text: `Use this link to reset your password. It expires in 30 minutes:\n\n${resetUrl.toString()}`,
    html: `<p>Use the link below to reset your password. It expires in 30 minutes.</p><p><a href="${resetUrl.toString()}">Reset password</a></p>`
  });
}
