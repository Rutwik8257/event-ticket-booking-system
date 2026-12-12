import type { RequestHandler } from "express";

import * as eventService from "../services/event.service";

import {
    addSeatsSchema,
    createEventSchema,
    searchEventSchema,
    updateEventSchema,
} from "../validators/event.validator";

import { ApiError } from "../utils/apiError";
import { validate } from "../utils/validate";

const getEventId = (id: unknown): string => {
  if (typeof id !== "string") {
    throw new ApiError(
      400,
      "INVALID_EVENT_ID",
      "Invalid event ID"
    );
  }

  return id;
};

export const createEvent: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const input = validate(createEventSchema, req.body);
    const event = await eventService.createEvent(input);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const getEvents: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const events = await eventService.getUpcomingEvents();

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

export const searchEvents: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const input = validate(searchEventSchema, req.query);
    const events = await eventService.searchEvents(input);

    res.status(200).json({
      success: true,
      message: "Search completed successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEvent: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const input = validate(updateEventSchema, req.body);

    const event = await eventService.updateEvent(
      getEventId(req.params.id),
      input
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEvent: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    await eventService.deleteEvent(
      getEventId(req.params.id)
    );

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const addSeats: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const input = validate(addSeatsSchema, req.body);

    const event = await eventService.addSeats(
      getEventId(req.params.id),
      input.seats
    );

    res.status(200).json({
      success: true,
      message: "Seats added successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};