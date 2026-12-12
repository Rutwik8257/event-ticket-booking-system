import type { RequestHandler } from "express";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const verifyOrigin: RequestHandler = (
  req,
  _res,
  next
) => {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const origin = req.get("Origin");

  if (origin && origin !== env.CLIENT_URL) {
    next(
      new ApiError(
        403,
        "INVALID_ORIGIN",
        "Request origin is not allowed"
      )
    );

    return;
  }

  next();
};