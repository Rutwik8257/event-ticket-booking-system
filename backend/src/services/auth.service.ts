import bcrypt from "bcryptjs";
import { User } from "../models/user.model";
import type { RegisterInput } from "../validators/auth.validator";

const SALT_ROUNDS = 12;

export const registerUser = async (input: RegisterInput) => {
  const passwordHash = await bcrypt.hash(
    input.password,
    SALT_ROUNDS
  );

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
};