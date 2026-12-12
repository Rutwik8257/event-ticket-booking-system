import type { RegisterInput } from "../validators/auth.validator";

export const provisionAdmin = async (
  _input: RegisterInput
): Promise<void> => {
  throw new Error("Administrator provisioning not implemented");
};