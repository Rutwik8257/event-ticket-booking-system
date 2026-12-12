import type { SignOptions } from "jsonwebtoken";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { env } from "../config/env";
export const generateToken = (userId: string): string => {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    jwtid: randomUUID(),
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });
};

export const verifyToken = (token: string): string => {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string"
  ) {
    throw new Error("Invalid token payload");
  }

  return payload.sub;
};