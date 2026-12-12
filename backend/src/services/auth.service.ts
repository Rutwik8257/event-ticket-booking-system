
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model";
import { ApiError } from "../utils/apiError";
import { generateToken } from "../utils/jwt";
import type {
    LoginInput,
    RegisterInput,
} from "../validators/auth.validator";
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

export const loginUser = async (input: LoginInput) => {
  const user = await User.findOne({
    email: input.email,
  }).select("+passwordHash");

  if (!user) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  const token = generateToken(user._id.toString());

  return {
    token,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};