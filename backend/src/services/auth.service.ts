
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model";
import { ApiError } from "../utils/apiError";
import type { RegisterInput } from "../validators/auth.validator";

const SALT_ROUNDS = 12;

export const registerUser = async (input: RegisterInput) => {
  const passwordHash = await bcrypt.hash(
    input.password,
    SALT_ROUNDS
  );

  try {
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "user",
    });

    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
  } catch (error) {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      throw new ApiError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "An account with this email already exists"
      );
    }

    throw error;
  }
};
