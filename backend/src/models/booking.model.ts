import mongoose, { Schema, Types } from "mongoose";

export interface IBooking {
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: "confirmed" | "cancelled";
  bookedAt: Date;
  cancelledAt: Date | null;
}

const bookingSchema = new Schema<IBooking>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },

    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
      required: true,
    },

    bookedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },
  }
);

bookingSchema.index({ userId: 1, bookedAt: -1 });
bookingSchema.index({ eventId: 1 });

export const Booking = mongoose.model<IBooking>(
  "Booking",
  bookingSchema
);