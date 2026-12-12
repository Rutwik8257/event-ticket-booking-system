import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model";
import { ApiError } from "../utils/apiError";

import {
    registerSchema,
    type RegisterInput,
} from "../validators/auth.validator";

export const provisionAdmin = async (
  input: RegisterInput
): Promise<void> => {
  const data = registerSchema.parse(input);

  await User.init();

  const existingUser = await User.findOne({
    email: data.email,
  });

  if (existingUser) {
    if (existingUser.role !== "admin") {
      throw new ApiError(
        409,
        "ADMIN_EMAIL_CONFLICT",
        "Email belongs to an existing regular user"
      );
    }

    return;
  }

  const passwordHash = await bcrypt.hash(
    data.password,
    12
  );

  try {
    await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: "admin",
    });
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      const user = await User.findOne({
        email: data.email,
      });

      if (user?.role === "admin") {
        return;
      }

      throw new ApiError(
        409,
        "ADMIN_EMAIL_CONFLICT",
        "Email belongs to an existing regular user"
      );
    }

    throw error;
  }
};