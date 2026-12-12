import {
    createHmac,
    randomBytes,
    timingSafeEqual,
} from "node:crypto";

import { env } from "../config/env";

const createSignature = (
  sessionToken: string,
  nonce: string
): string => {
  return createHmac("sha256", env.CSRF_SECRET)
    .update(`${sessionToken}.${nonce}`)
    .digest("hex");
};

export const generateCsrfToken = (
  sessionToken: string
): string => {
  const nonce = randomBytes(32).toString("hex");

  const signature = createSignature(
    sessionToken,
    nonce
  );

  return `${nonce}.${signature}`;
};

export const validateCsrfToken = (
  sessionToken: string,
  csrfToken: string
): boolean => {
  const parts = csrfToken.split(".");

  if (parts.length !== 2) {
    return false;
  }

  const [nonce, signature] = parts;

  if (
    !/^[a-f0-9]{64}$/.test(nonce) ||
    !/^[a-f0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expectedSignature = createSignature(
    sessionToken,
    nonce
  );

  return timingSafeEqual(
    Buffer.from(signature, "hex"),
    Buffer.from(expectedSignature, "hex")
  );
};