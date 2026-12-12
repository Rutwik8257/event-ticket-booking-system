import type { RequestHandler } from "express";

export const authorize = (
  ..._roles: Array<"user" | "admin">
): RequestHandler => {
  return (_req, _res, next) => {
    next();
  };
};