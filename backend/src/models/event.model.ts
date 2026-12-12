import mongoose, { Schema } from "mongoose";

export const MAX_SEATS = 1000000;
export const MAX_TICKET_PRICE = 100000000;

export interface IEvent {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    dateTime: {
      type: Date,
      required: true,
    },

    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_TICKET_PRICE,
      validate: Number.isInteger,
    },

    totalSeats: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_SEATS,
      validate: Number.isInteger,
    },

    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_SEATS,
      validate: Number.isInteger,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1, dateTime: 1 });

export const Event = mongoose.model<IEvent>(
  "Event",
  eventSchema
);