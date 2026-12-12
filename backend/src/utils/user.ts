import type { Types } from "mongoose";

interface UserResponseSource {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: "user" | "admin";
}

export const toPublicUser = (user: UserResponseSource) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});