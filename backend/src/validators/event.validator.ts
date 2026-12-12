import { z } from "zod";
import {
    MAX_SEATS,
    MAX_TICKET_PRICE,
} from "../models/event.model";

const eventCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .regex(/^[a-zA-Z0-9_-]+$/)
  .toUpperCase();

const futureDateSchema = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine(
    (date) => date.getTime() > Date.now(),
    "Event date must be in the future"
  );

const eventFields = {
  eventCode: eventCodeSchema,
  name: z.string().trim().min(1).max(150),
  venue: z.string().trim().min(1).max(200),
  category: z.string().trim().min(1).max(100),
  dateTime: futureDateSchema,
  ticketPrice: z.number().int().min(0).max(MAX_TICKET_PRICE),
};

export const createEventSchema = z
  .object({
    ...eventFields,
    seatsAvailable: z.number().int().min(0).max(MAX_SEATS),
  })
  .strict();

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

export const addSeatsSchema = z
  .object({
    seats: z.number().int().min(1).max(MAX_SEATS),
  })
  .strict();

const searchText = z.string().trim().min(1).max(150);

const queryPrice = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(0).max(MAX_TICKET_PRICE));

const queryDate = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const searchEventSchema = z
  .object({
    name: searchText.optional(),
    venue: searchText.optional(),
    category: searchText.optional(),
    startDate: queryDate.optional(),
    endDate: queryDate.optional(),
    minPrice: queryPrice.optional(),
    maxPrice: queryPrice.optional(),
  })
  .strict()
  .refine(
    (data) =>
      !data.startDate ||
      !data.endDate ||
      data.startDate <= data.endDate,
    "Invalid date range"
  )
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    "Invalid price range"
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventInput = z.infer<typeof searchEventSchema>;