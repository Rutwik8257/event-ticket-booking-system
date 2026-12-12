import {
    beforeAll,
    describe,
    expect,
    it,
    jest
} from "@jest/globals";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";
import app from "../../src/app";

import { Booking } from "../../src/models/booking.model";
import { Event } from "../../src/models/event.model";
import { User } from "../../src/models/user.model";

const password = "SecurePass123!";

const loginAs = async (
  email = "user@example.com",
  role: "user" | "admin" = "user"
) => {
  const user = await User.create({
    name: "Test User",
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role,
  });

  const agent = request.agent(app);

  const loginResponse = await agent
    .post("/api/auth/login")
    .send({ email, password });

  expect(loginResponse.status).toBe(200);

  const csrfResponse = await agent
    .get("/api/auth/csrf-token");

  expect(csrfResponse.status).toBe(200);

  return {
    agent,
    userId: user._id.toString(),
    csrfToken: csrfResponse.body.data.csrfToken as string,
  };
};

type Session = Awaited<ReturnType<typeof loginAs>>;

const createEvent = async (
  overrides: Record<string, unknown> = {}
) => {
  return Event.create({
    eventCode: "TECH001",
    name: "Technology Conference",
    venue: "Hyderabad",
    category: "Technology",
    dateTime: new Date(Date.now() + 7 * 86400000),
    ticketPrice: 50000,
    totalSeats: 10,
    seatsAvailable: 10,
    ...overrides,
  });
};

const bookTickets = (
  session: Session,
  eventId: string,
  tickets: unknown
) =>
  session.agent
    .post(`/api/events/${eventId}/book`)
    .set("X-CSRF-Token", session.csrfToken)
    .send({ tickets });

const cancelBooking = (
  session: Session,
  bookingId: string
) =>
  session.agent
    .post(`/api/bookings/${bookingId}/cancel`)
    .set("X-CSRF-Token", session.csrfToken);

beforeAll(async () => {
  await Promise.all([
    User.init(),
    Event.init(),
    Booking.init(),
  ]);
});

describe("POST /api/events/:id/book", () => {
  it("should create a booking and deduct available seats", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const response = await bookTickets(
      user,
      event._id.toString(),
      2
    );

    expect(response.status).toBe(201);

    expect(response.body.data).toMatchObject({
      userId: user.userId,
      eventId: event._id.toString(),
      tickets: 2,
      unitPrice: 50000,
      totalPrice: 100000,
      status: "confirmed",
      cancelledAt: null,
    });

    expect(response.body.data.id).toEqual(
      expect.any(String)
    );

    expect(response.body.data.bookedAt).toBeDefined();

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(8);
    expect(updatedEvent?.totalSeats).toBe(10);

    const booking = await Booking.findById(
      response.body.data.id
    );

    expect(booking).not.toBeNull();
    expect(booking?.tickets).toBe(2);
    expect(booking?.totalPrice).toBe(100000);
  });

  it.each([0, -1, 1.5, "2", null, undefined])(
    "should reject invalid ticket quantity: %s",
    async (tickets) => {
      const user = await loginAs();
      const event = await createEvent();

      const response = await bookTickets(
        user,
        event._id.toString(),
        tickets
      );

      expect(response.status).toBe(400);

      const updatedEvent = await Event.findById(event._id);

      expect(updatedEvent?.seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    }
  );

  it("should reject bookings exceeding available seats", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const response = await bookTickets(
      user,
      event._id.toString(),
      11
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("INSUFFICIENT_SEATS");

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("should allow booking all remaining seats", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const response = await bookTickets(
      user,
      event._id.toString(),
      10
    );

    expect(response.status).toBe(201);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(0);
  });

  it("should reject booking a sold-out event", async () => {
    const user = await loginAs();

    const event = await createEvent({
      seatsAvailable: 0,
    });

    const response = await bookTickets(
      user,
      event._id.toString(),
      1
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("INSUFFICIENT_SEATS");
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("should reject bookings for past events", async () => {
    const user = await loginAs();

    const event = await createEvent({
      dateTime: new Date("2020-01-01"),
    });

    const response = await bookTickets(
      user,
      event._id.toString(),
      2
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("EVENT_ALREADY_STARTED");

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("should return 404 for a nonexistent event", async () => {
    const user = await loginAs();

    const response = await bookTickets(
      user,
      new mongoose.Types.ObjectId().toString(),
      2
    );

    expect(response.status).toBe(404);
  });

  it("should reject malformed event IDs", async () => {
    const user = await loginAs();

    const response = await bookTickets(
      user,
      "invalid-id",
      2
    );

    expect(response.status).toBe(400);
  });

  it("should reject unauthenticated booking requests", async () => {
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);
  });

  it("should reject booking requests without CSRF protection", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const response = await user.agent
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("INVALID_CSRF_TOKEN");
  });

  it("should reject client-supplied ticket prices", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const response = await user.agent
      .post(`/api/events/${event._id}/book`)
      .set("X-CSRF-Token", user.csrfToken)
      .send({
        tickets: 2,
        totalPrice: 1,
      });

    expect(response.status).toBe(400);
    expect(await Booking.countDocuments()).toBe(0);
  });
});

describe("Booking concurrency and atomicity", () => {
  it("should prevent overselling during concurrent bookings", async () => {
    const firstUser = await loginAs("first@example.com");
    const secondUser = await loginAs("second@example.com");

    const event = await createEvent({
      totalSeats: 5,
      seatsAvailable: 5,
    });

    const responses = await Promise.all([
      bookTickets(firstUser, event._id.toString(), 4),
      bookTickets(secondUser, event._id.toString(), 4),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(1);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it("should allow concurrent bookings when enough seats exist", async () => {
    const firstUser = await loginAs("first@example.com");
    const secondUser = await loginAs("second@example.com");

    const event = await createEvent();

    const responses = await Promise.all([
      bookTickets(firstUser, event._id.toString(), 3),
      bookTickets(secondUser, event._id.toString(), 4),
    ]);

    expect(
      responses.every((response) => response.status === 201)
    ).toBe(true);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(3);
    expect(await Booking.countDocuments()).toBe(2);
  });

  it("should roll back seat deduction when booking creation fails", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const createSpy = jest
      .spyOn(Booking, "create")
      .mockRejectedValueOnce(
        new Error("Simulated booking persistence failure")
      );

    try {
      const response = await bookTickets(
        user,
        event._id.toString(),
        3
      );

      expect(response.status).toBe(500);

      const updatedEvent = await Event.findById(event._id);

      expect(updatedEvent?.seatsAvailable).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    } finally {
      createSpy.mockRestore();
    }
  });
});

describe("GET /api/bookings/me", () => {
  it("should return only bookings belonging to the current user", async () => {
    const firstUser = await loginAs("first@example.com");
    const secondUser = await loginAs("second@example.com");

    const event = await createEvent();

    const firstBooking = await bookTickets(
      firstUser,
      event._id.toString(),
      2
    );

    const secondBooking = await bookTickets(
      secondUser,
      event._id.toString(),
      3
    );

    expect(firstBooking.status).toBe(201);
    expect(secondBooking.status).toBe(201);

    const response = await firstUser.agent
      .get("/api/bookings/me");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].id).toBe(
      firstBooking.body.data.id
    );

    expect(response.body.data[0].event).toMatchObject({
      name: "Technology Conference",
      venue: "Hyderabad",
      category: "Technology",
    });
  });

  it("should return an empty array for users without bookings", async () => {
    const user = await loginAs();

    const response = await user.agent
      .get("/api/bookings/me");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  it("should reject unauthenticated booking history requests", async () => {
    const response = await request(app)
      .get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  it("should preserve the original booking price after event price changes", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const booking = await bookTickets(
      user,
      event._id.toString(),
      2
    );

    expect(booking.status).toBe(201);

    await Event.findByIdAndUpdate(event._id, {
      ticketPrice: 75000,
    });

    const response = await user.agent
      .get("/api/bookings/me");

    expect(response.status).toBe(200);
    expect(response.body.data[0].unitPrice).toBe(50000);
    expect(response.body.data[0].totalPrice).toBe(100000);
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  it("should cancel a booking and restore available seats", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const booking = await bookTickets(
      user,
      event._id.toString(),
      3
    );

    expect(booking.status).toBe(201);

    const response = await cancelBooking(
      user,
      booking.body.data.id
    );

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("cancelled");
    expect(response.body.data.cancelledAt).not.toBeNull();

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(10);
    expect(updatedEvent?.totalSeats).toBe(10);

    const storedBooking = await Booking.findById(
      booking.body.data.id
    );

    expect(storedBooking?.status).toBe("cancelled");

    const history = await user.agent
      .get("/api/bookings/me");

    expect(history.body.data).toHaveLength(1);
    expect(history.body.data[0].status).toBe("cancelled");
  });

  it("should prevent cancelling another user's booking", async () => {
    const owner = await loginAs("owner@example.com");
    const otherUser = await loginAs("other@example.com");

    const event = await createEvent();

    const booking = await bookTickets(
      owner,
      event._id.toString(),
      2
    );

    expect(booking.status).toBe(201);

    const response = await cancelBooking(
      otherUser,
      booking.body.data.id
    );

    expect(response.status).toBe(403);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(8);
  });

  it("should prevent double cancellation", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const booking = await bookTickets(
      user,
      event._id.toString(),
      2
    );

    expect(booking.status).toBe(201);

    expect(
      (await cancelBooking(user, booking.body.data.id)).status
    ).toBe(200);

    const response = await cancelBooking(
      user,
      booking.body.data.id
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("BOOKING_ALREADY_CANCELLED");

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it("should reject cancellation after the event starts", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const booking = await bookTickets(
      user,
      event._id.toString(),
      2
    );

    expect(booking.status).toBe(201);

    await Event.findByIdAndUpdate(event._id, {
      dateTime: new Date("2020-01-01"),
    });

    const response = await cancelBooking(
      user,
      booking.body.data.id
    );

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("EVENT_ALREADY_STARTED");

    const storedBooking = await Booking.findById(
      booking.body.data.id
    );

    expect(storedBooking?.status).toBe("confirmed");

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(8);
  });

  it("should return 404 for a nonexistent booking", async () => {
    const user = await loginAs();

    const response = await cancelBooking(
      user,
      new mongoose.Types.ObjectId().toString()
    );

    expect(response.status).toBe(404);
  });

  it("should reject malformed booking IDs", async () => {
    const user = await loginAs();

    const response = await cancelBooking(
      user,
      "invalid-id"
    );

    expect(response.status).toBe(400);
  });

  it("should reject unauthenticated cancellation requests", async () => {
    const response = await request(app)
      .post(`/api/bookings/${new mongoose.Types.ObjectId()}/cancel`);

    expect(response.status).toBe(401);
  });

  it("should reject cancellation without a CSRF token", async () => {
    const user = await loginAs();

    const response = await user.agent
      .post(`/api/bookings/${new mongoose.Types.ObjectId()}/cancel`);

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("INVALID_CSRF_TOKEN");
  });

  it("should restore seats only once during concurrent cancellation", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const booking = await bookTickets(
      user,
      event._id.toString(),
      3
    );

    expect(booking.status).toBe(201);

    const responses = await Promise.all([
      cancelBooking(user, booking.body.data.id),
      cancelBooking(user, booking.body.data.id),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it("should roll back cancellation when seat restoration fails", async () => {
    const user = await loginAs();
    const event = await createEvent();

    const booking = await bookTickets(
      user,
      event._id.toString(),
      2
    );

    expect(booking.status).toBe(201);

    const updateSpy = jest
      .spyOn(Event, "updateOne")
      .mockImplementationOnce(() => {
        throw new Error("Simulated seat restoration failure");
      });

    try {
      const response = await cancelBooking(
        user,
        booking.body.data.id
      );

      expect(response.status).toBe(500);

      const storedBooking = await Booking.findById(
        booking.body.data.id
      );

      const updatedEvent = await Event.findById(event._id);

      expect(storedBooking?.status).toBe("confirmed");
      expect(storedBooking?.cancelledAt).toBeNull();
      expect(updatedEvent?.seatsAvailable).toBe(8);
    } finally {
      updateSpy.mockRestore();
    }
  });
});