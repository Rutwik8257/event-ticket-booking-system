import { Router } from "express";

import {
    getCsrfToken,
    getCurrentUser,
    login,
    logout,
    register,
} from "../controllers/auth.controller";

import { authenticate } from "../middleware/auth.middleware";

import {
    verifyCsrfIfAuthenticated,
} from "../middleware/csrf.middleware";

import {
    createAuthRateLimiter,
} from "../middleware/rateLimit.middleware";

import { env } from "../config/env";

const router = Router();

const authLimit = env.NODE_ENV === "test" ? 1000 : 10;

const loginLimiter = createAuthRateLimiter(authLimit);
const registerLimiter = createAuthRateLimiter(authLimit);

router.post("/register", registerLimiter, register);

router.post("/login", loginLimiter, login);

router.get("/me", authenticate, getCurrentUser);

router.get(
  "/csrf-token",
  authenticate,
  getCsrfToken
);

router.post(
  "/logout",
  verifyCsrfIfAuthenticated,
  logout
);

export default router;