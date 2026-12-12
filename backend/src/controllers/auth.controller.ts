import type {
    NextFunction,
    Request,
    Response,
} from "express";
import { loginUser, registerUser } from "../services/auth.service";
import { ApiError } from "../utils/apiError";
import {
    AUTH_COOKIE_NAME,
    authCookieOptions,
} from "../utils/cookie";
import { generateCsrfToken } from "../utils/csrf";
import {
    loginSchema,
    registerSchema,
} from "../validators/auth.validator";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Invalid registration data"
      );
    }

    const user = await registerUser(result.data);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      throw new ApiError(
        400,
        "VALIDATION_ERROR",
        "Invalid login data"
      );
    }

    const { token, user } = await loginUser(result.data);

    res.cookie(
      AUTH_COOKIE_NAME,
      token,
      authCookieOptions
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(
      new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      )
    );

    return;
  }

  res.status(200).json({
    success: true,
    message: "User retrieved successfully",
    data: req.user,
  });
};

export const logout = (
  _req: Request,
  res: Response
): void => {
  res.clearCookie(
    AUTH_COOKIE_NAME,
    authCookieOptions
  );

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
};
export const getCsrfToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const sessionToken = req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof sessionToken !== "string") {
    next(
      new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      )
    );

    return;
  }

  res.set("Cache-Control", "no-store");

  res.status(200).json({
    success: true,
    message: "CSRF token generated successfully",
    data: {
      csrfToken: generateCsrfToken(sessionToken),
    },
  });
};