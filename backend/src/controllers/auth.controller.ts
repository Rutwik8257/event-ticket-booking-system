
import type {
    NextFunction,
    Request,
    Response,
} from "express";

import { registerUser } from "../services/auth.service";
import { ApiError } from "../utils/apiError";
import { registerSchema } from "../validators/auth.validator";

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
