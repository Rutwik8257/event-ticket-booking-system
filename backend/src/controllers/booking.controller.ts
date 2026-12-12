import type { RequestHandler } from "express";

import * as bookingService from "../services/booking.service";

import { createBookingSchema } from "../validators/booking.validator";

import { ApiError } from "../utils/apiError";
import { validate } from "../utils/validate";

const getId = (id: unknown): string => {
  if (typeof id !== "string") {
    throw new ApiError(
      400,
      "INVALID_ID",
      "Invalid resource ID"
    );
  }

  return id;
};

export const bookTickets: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user) {
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      );
    }

    const input = validate(
      createBookingSchema,
      req.body
    );

    const booking = await bookingService.bookTickets(
      req.user.id,
      getId(req.params.id),
      input.tickets
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBookings: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user) {
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      );
    }

    const bookings = await bookingService.getMyBookings(
      req.user.id
    );

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    if (!req.user) {
      throw new ApiError(
        401,
        "UNAUTHENTICATED",
        "Authentication required"
      );
    }

    const booking = await bookingService.cancelBooking(
      req.user.id,
      getId(req.params.id)
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};