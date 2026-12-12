import type {
    NextFunction,
    Request,
    Response,
} from "express";

import mongoose from "mongoose";
import { User } from "../models/user.model";
import { ApiError } from "../utils/apiError";
import { AUTH_COOKIE_NAME } from "../utils/cookie";
import { verifyToken } from "../utils/jwt";

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token || typeof token !== "string") {
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      );
    }

    let userId: string;

    try {
      userId = verifyToken(token);

      if (!mongoose.isObjectIdOrHexString(userId)) {
        throw new Error("Invalid user ID");
      }
    } catch {
      throw new ApiError(
        401,
        "INVALID_TOKEN",
        "Invalid or expired authentication token"
      );
    }

    const user = await User.findById(userId);

    if (!user) {
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      );
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
};