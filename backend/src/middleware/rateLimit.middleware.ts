import { rateLimit } from "express-rate-limit";

export const createAuthRateLimiter = (
  limit = 10
) => {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: true,

    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message: "Too many attempts. Please try again later.",
        code: "RATE_LIMIT_EXCEEDED",
      });
    },
  });
};