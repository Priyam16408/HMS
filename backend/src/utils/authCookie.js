import { env } from "../config/env.js";

const cookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: "strict",
  path: "/api"
};

export function setAuthCookie(res, token, expiresAt) {
  res.cookie("hms_token", token, {
    ...cookieOptions,
    expires: expiresAt
  });
}

export function clearAuthCookie(res) {
  res.clearCookie("hms_token", cookieOptions);
}
