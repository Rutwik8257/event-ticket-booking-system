import type { RequestHandler } from "express";
import { ApiError } from "../utils/apiError";
import { AUTH_COOKIE_NAME } from "../utils/cookie";
import { validateCsrfToken } from "../utils/csrf";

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

  if (!sessionToken) {
    next();
    return;
  }

  verifyCsrf(req, res, next);
};