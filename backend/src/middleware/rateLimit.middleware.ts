import type { RequestHandler } from "express";

export const createAuthRateLimiter = (
  _limit = 10
): RequestHandler => {
  return (_req, _res, next) => {
    next();
  };
};