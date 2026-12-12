
import type { Request, Response } from "express";
import { registerUser } from "../services/auth.service";
import { registerSchema } from "../validators/auth.validator";

export const register = async (
  req: Request,
  res: Response
): Promise<void> => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      success: false,
      message: "Invalid registration data",
      code: "VALIDATION_ERROR",
    });

    return;
  }

  try {
    const user = await registerUser(result.data);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Unable to register user",
      code: "INTERNAL_SERVER_ERROR",
    });
  }
};
