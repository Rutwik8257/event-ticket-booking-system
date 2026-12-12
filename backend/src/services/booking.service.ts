import type { HydratedDocument } from "mongoose";
import mongoose from "mongoose";

import { Event } from "../models/event.model";

import {
    Booking,
    type IBooking,
} from "../models/booking.model";

import { ApiError } from "../utils/apiError";

const validateId = (
  id: string,
  code: string,
  message: string
): void => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, code, message);
  }
};

const toBookingResponse = (
  booking: HydratedDocument<IBooking>
) => ({
  id: booking._id.toString(),
  userId: booking.userId.toString(),
  eventId: booking.eventId.toString(),
  tickets: booking.tickets,
  unitPrice: booking.unitPrice,
  totalPrice: booking.totalPrice,
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
});

export const bookTickets = async (
  userId: string,
  eventId: string,
  tickets: number
) => {
  validateId(
    eventId,
    "INVALID_EVENT_ID",
    "Invalid event ID"
  );

  return mongoose.connection.transaction(
    async (session) => {
      const now = new Date();

      const event = await Event.findOneAndUpdate(
        {
          _id: eventId,
          dateTime: { $gt: now },
          seatsAvailable: { $gte: tickets },
        },
        {
          $inc: {
            seatsAvailable: -tickets,
          },
        },
        {
          new: true,
          session,
        }
      );

      if (!event) {
        const existingEvent = await Event.findById(
          eventId
        ).session(session);

        if (!existingEvent) {
          throw new ApiError(
            404,
            "EVENT_NOT_FOUND",
            "Event not found"
          );
        }

        if (existingEvent.dateTime <= now) {
          throw new ApiError(
            409,
            "EVENT_ALREADY_STARTED",
            "Cannot book tickets for an event that has started"
          );
        }

        throw new ApiError(
          409,
          "INSUFFICIENT_SEATS",
          "Not enough seats are available"
        );
      }

      const unitPrice = event.ticketPrice;
      const totalPrice = unitPrice * tickets;

      const [booking] = await Booking.create(
        [
          {
            userId,
            eventId,
            tickets,
            unitPrice,
            totalPrice,
            status: "confirmed",
            bookedAt: now,
            cancelledAt: null,
          },
        ],
        { session }
      );

      return toBookingResponse(booking);
    }
  );
};

interface BookingEventDetails {
  _id: mongoose.Types.ObjectId;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
}

export const getMyBookings = async (
  userId: string
) => {
  const bookings = await Booking.find({
    userId,
  })
    .sort({ bookedAt: -1, _id: -1 })
    .populate<{
      eventId: BookingEventDetails | null;
    }>({
      path: "eventId",
      select: "eventCode name venue category dateTime",
    });

  return bookings.map((booking) => ({
    id: booking._id.toString(),
    userId: booking.userId.toString(),
    eventId: booking.eventId?._id.toString() ?? null,
    tickets: booking.tickets,
    unitPrice: booking.unitPrice,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,

    event: booking.eventId
      ? {
          id: booking.eventId._id.toString(),
          eventCode: booking.eventId.eventCode,
          name: booking.eventId.name,
          venue: booking.eventId.venue,
          category: booking.eventId.category,
          dateTime: booking.eventId.dateTime,
        }
      : null,
  }));
};

export const cancelBooking = async (
  userId: string,
  bookingId: string
) => {
  validateId(
    bookingId,
    "INVALID_BOOKING_ID",
    "Invalid booking ID"
  );

  return mongoose.connection.transaction(
    async (session) => {
      const now = new Date();

      const booking = await Booking.findById(
        bookingId
      ).session(session);

      if (!booking) {
        throw new ApiError(
          404,
          "BOOKING_NOT_FOUND",
          "Booking not found"
        );
      }

      if (booking.userId.toString() !== userId) {
        throw new ApiError(
          403,
          "FORBIDDEN",
          "You can only cancel your own bookings"
        );
      }

      if (booking.status === "cancelled") {
        throw new ApiError(
          409,
          "BOOKING_ALREADY_CANCELLED",
          "This booking has already been cancelled"
        );
      }

      const event = await Event.findById(
        booking.eventId
      ).session(session);

      if (!event) {
        throw new ApiError(
          404,
          "EVENT_NOT_FOUND",
          "Associated event not found"
        );
      }

      if (event.dateTime <= now) {
        throw new ApiError(
          409,
          "EVENT_ALREADY_STARTED",
          "Cannot cancel bookings after the event starts"
        );
      }

      const cancelledBooking =
        await Booking.findOneAndUpdate(
          {
            _id: bookingId,
            userId,
            status: "confirmed",
          },
          {
            $set: {
              status: "cancelled",
              cancelledAt: now,
            },
          },
          {
            new: true,
            session,
          }
        );

      if (!cancelledBooking) {
        throw new ApiError(
          409,
          "BOOKING_ALREADY_CANCELLED",
          "This booking has already been cancelled"
        );
      }

      const seatUpdate = await Event.updateOne(
        {
          _id: booking.eventId,
          dateTime: { $gt: now },

          $expr: {
            $lte: [
              {
                $add: [
                  "$seatsAvailable",
                  booking.tickets,
                ],
              },
              "$totalSeats",
            ],
          },
        },
        {
          $inc: {
            seatsAvailable: booking.tickets,
          },
        },
        { session }
      );

      if (seatUpdate.modifiedCount !== 1) {
        throw new ApiError(
          409,
          "SEAT_RESTORATION_FAILED",
          "Unable to restore booking seats"
        );
      }

      return toBookingResponse(cancelledBooking);
    }
  );
};

