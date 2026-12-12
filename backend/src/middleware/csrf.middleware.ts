import type { RequestHandler } from "express";
import { ApiError } from "../utils/apiError";
import { AUTH_COOKIE_NAME } from "../utils/cookie";
import { validateCsrfToken } from "../utils/csrf";
import { verifyToken } from "../utils/jwt";

export const verifyCsrf: RequestHandler = (
  req,
  _res,
  next
) => {
  const sessionToken = req.cookies?.[AUTH_COOKIE_NAME];

  const csrfToken = req.get("X-CSRF-Token");

  if (
    typeof sessionToken !== "string" ||
    !csrfToken ||
    !validateCsrfToken(sessionToken, csrfToken)
  ) {
    next(
      new ApiError(
        403,
        "INVALID_CSRF_TOKEN",
        "Invalid or missing CSRF token"
      )
    );

    return;
  }

  next();
};

export const verifyCsrfIfAuthenticated: RequestHandler = (
  req,
  res,
  next
) => {
  const sessionToken = req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof sessionToken !== "string") {
    next();
    return;
  }

  try {
    verifyToken(sessionToken);
  } catch {
    // Invalid or expired sessions can be cleared safely.
    next();
    return;
  }

  // Valid sessions must still provide CSRF protection.
  verifyCsrf(req, res, next);
};