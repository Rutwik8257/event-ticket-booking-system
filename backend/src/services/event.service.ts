import type { HydratedDocument } from "mongoose";
import mongoose from "mongoose";

import {
    Event,
    MAX_SEATS,
    type IEvent,
} from "../models/event.model";

import { Booking } from "../models/booking.model";
import { ApiError } from "../utils/apiError";

import type {
    CreateEventInput,
    SearchEventInput,
    UpdateEventInput,
} from "../validators/event.validator";

const validateId = (id: string): void => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(
      400,
      "INVALID_EVENT_ID",
      "Invalid event ID"
    );
  }
};

const eventNotFound = () =>
  new ApiError(404, "EVENT_NOT_FOUND", "Event not found");

const handleEventError = (error: unknown): never => {
  if (
    error instanceof mongoose.mongo.MongoServerError &&
    error.code === 11000
  ) {
    throw new ApiError(
      409,
      "EVENT_CODE_EXISTS",
      "An event with this code already exists"
    );
  }

  throw error;
};

const toEventResponse = (
  event: HydratedDocument<IEvent>
) => ({
  id: event._id.toString(),
  eventCode: event.eventCode,
  name: event.name,
  venue: event.venue,
  category: event.category,
  dateTime: event.dateTime,
  ticketPrice: event.ticketPrice,
  totalSeats: event.totalSeats,
  seatsAvailable: event.seatsAvailable,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createEvent = async (
  input: CreateEventInput
) => {
  try {
    const event = await Event.create({
      ...input,
      totalSeats: input.seatsAvailable,
    });

    return toEventResponse(event);
  } catch (error) {
    return handleEventError(error);
  }
};

export const getUpcomingEvents = async () => {
  const events = await Event.find({
    dateTime: { $gt: new Date() },
  }).sort({ dateTime: 1, _id: 1 });

  return events.map(toEventResponse);
};

export const searchEvents = async (
  input: SearchEventInput
) => {
  const filter: Record<string, unknown> = {};

  const dateFilter: Record<string, Date> = {
    $gt: new Date(),
  };

  if (input.startDate) {
    dateFilter.$gte = input.startDate;
  }

  if (input.endDate) {
    dateFilter.$lte = input.endDate;
  }

  filter.dateTime = dateFilter;

  if (input.name) {
    filter.name = {
      $regex: escapeRegex(input.name),
      $options: "i",
    };
  }

  if (input.venue) {
    filter.venue = {
      $regex: escapeRegex(input.venue),
      $options: "i",
    };
  }

  if (input.category) {
    filter.category = {
      $regex: `^${escapeRegex(input.category)}$`,
      $options: "i",
    };
  }

  if (
    input.minPrice !== undefined ||
    input.maxPrice !== undefined
  ) {
    const priceFilter: Record<string, number> = {};

    if (input.minPrice !== undefined) {
      priceFilter.$gte = input.minPrice;
    }

    if (input.maxPrice !== undefined) {
      priceFilter.$lte = input.maxPrice;
    }

    filter.ticketPrice = priceFilter;
  }

  const events = await Event.find(filter).sort({
    dateTime: 1,
    _id: 1,
  });

  return events.map(toEventResponse);
};

export const updateEvent = async (
  id: string,
  input: UpdateEventInput
) => {
  validateId(id);

  try {
    return await mongoose.connection.transaction(
      async (session) => {
        const existing = await Event.findById(id)
          .session(session);

        if (!existing) {
          throw eventNotFound();
        }

        const isRescheduling =
          input.dateTime !== undefined &&
          input.dateTime.getTime() !==
            existing.dateTime.getTime();

        if (isRescheduling) {
          const hasBookings = await Booking.exists({
            eventId: id,
          }).session(session);

          if (hasBookings) {
            throw new ApiError(
              409,
              "EVENT_HAS_BOOKINGS",
              "Events with bookings cannot be rescheduled"
            );
          }
        }

        const event = await Event.findByIdAndUpdate(
          id,
          { $set: input },
          {
            new: true,
            runValidators: true,
            session,
          }
        );

        if (!event) {
          throw eventNotFound();
        }

        return toEventResponse(event);
      }
    );
  } catch (error) {
    return handleEventError(error);
  }
};

export const deleteEvent = async (
  id: string
): Promise<void> => {
  validateId(id);

  await mongoose.connection.transaction(
    async (session) => {
      const event = await Event.findById(id)
        .session(session);

      if (!event) {
        throw eventNotFound();
      }

      const hasBookings = await Booking.exists({
        eventId: id,
      }).session(session);

      if (hasBookings) {
        throw new ApiError(
          409,
          "EVENT_HAS_BOOKINGS",
          "Events with booking records cannot be deleted"
        );
      }

      await Event.deleteOne(
        { _id: id },
        { session }
      );
    }
  );
};

export const addSeats = async (
  id: string,
  seats: number
) => {
  validateId(id);

  const event = await Event.findOneAndUpdate(
    {
      _id: id,
      dateTime: { $gt: new Date() },
      totalSeats: { $lte: MAX_SEATS - seats },
    },
    {
      $inc: {
        totalSeats: seats,
        seatsAvailable: seats,
      },
    },
    {
      new: true,
    }
  );

  if (event) {
    return toEventResponse(event);
  }

  const existing = await Event.findById(id);

  if (!existing) {
    throw eventNotFound();
  }

  if (existing.dateTime <= new Date()) {
    throw new ApiError(
      409,
      "EVENT_ALREADY_STARTED",
      "Cannot add seats to an event that has started"
    );
  }

  throw new ApiError(
    409,
    "SEAT_LIMIT_EXCEEDED",
    "Maximum event capacity would be exceeded"
  );
};