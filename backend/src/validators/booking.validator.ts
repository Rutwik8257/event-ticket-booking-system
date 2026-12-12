import { z } from "zod";
import { MAX_SEATS } from "../models/event.model";

export const createBookingSchema = z
  .object({
    tickets: z.number().int().min(1).max(MAX_SEATS),
  })
  .strict();

export type CreateBookingInput = z.infer<
  typeof createBookingSchema
>;