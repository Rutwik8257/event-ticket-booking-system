import { z } from "zod";
import { ApiError } from "./apiError";

export const validate = <T>(
  schema: z.ZodType<T>,
  input: unknown
): T => {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      result.error.issues[0]?.message ||
        "Invalid request data"
    );
  }

  return result.data;
};