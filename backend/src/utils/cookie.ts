import type { CookieOptions } from "express";
import { env } from "../config/env";

export const AUTH_COOKIE_NAME = "access_token";

export const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};