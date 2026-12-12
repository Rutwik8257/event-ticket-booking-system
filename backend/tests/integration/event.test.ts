import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";

import {
    beforeAll,
    describe,
    expect,
    it,
} from "@jest/globals";

import app from "../../src/app";

import { Booking } from "../../src/models/booking.model";
import { Event } from "../../src/models/event.model";
import { User } from "../../src/models/user.model";

// Initialize database indexes before running tests
beforeAll(async () => {
  await Promise.all([
    User.init(),
    Event.init(),
    Booking.init(),
  ]);
});

const password = "SecurePass123!";

const futureDate = (days = 7) =>
  new Date(Date.now() + days * 86400000).toISOString();

const validEvent = () => ({
  eventCode: "TECH001",
  name: "Technology Conference",
  venue: "Hyderabad Convention Centre",
  category: "Technology",
  dateTime: futureDate(),
  ticketPrice: 50000,
  seatsAvailable: 100,
});

const loginAs = async (role: "user" | "admin") => {
  const email = `${role}@example.com`;

  await User.create({
    name: `${role} Test`,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role,
  });

  const agent = request.agent(app);

  const loginResponse = await agent
    .post("/api/auth/login")
    .send({ email, password });

  expect(loginResponse.status).toBe(200);

  const csrfResponse = await agent.get("/api/auth/csrf-token");

  expect(csrfResponse.status).toBe(200);

  return {
    agent,
    csrfToken: csrfResponse.body.data.csrfToken as string,
    userId: loginResponse.body.data.id as string,
  };
};

type Session = Awaited<ReturnType<typeof loginAs>>;

const createEvent = (
  session: Session,
  overrides: Record<string, unknown> = {}
) =>
  session.agent
    .post("/api/events")
    .set("X-CSRF-Token", session.csrfToken)
    .send({
      ...validEvent(),
      ...overrides,
    });

describe("POST /api/events", () => {
  it("should allow an admin to create an event", async () => {
    const admin = await loginAs("admin");

    const response = await createEvent(admin);

    expect(response.status).toBe(201);

    expect(response.body.data).toMatchObject({
      eventCode: "TECH001",
      name: "Technology Conference",
      ticketPrice: 50000,
      totalSeats: 100,
      seatsAvailable: 100,
    });

    expect(response.body.data.id).toEqual(expect.any(String));
  });

  it("should reject unauthenticated event creation", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(validEvent());

    expect(response.status).toBe(401);
  });

  it("should reject event creation by a regular user", async () => {
    const user = await loginAs("user");

    const response = await createEvent(user);

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("FORBIDDEN");
  });

  it("should reject event creation without a CSRF token", async () => {
    const admin = await loginAs("admin");

    const response = await admin.agent
      .post("/api/events")
      .send(validEvent());

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("INVALID_CSRF_TOKEN");
  });

  it("should reject duplicate event codes regardless of casing", async () => {
    const admin = await loginAs("admin");

    expect((await createEvent(admin)).status).toBe(201);

    const response = await createEvent(admin, {
      eventCode: "tech001",
    });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("EVENT_CODE_EXISTS");
  });

  it.each([
    ["missing name", { name: undefined }],
    ["empty venue", { venue: "" }],
    ["empty category", { category: "" }],
    ["missing event code", { eventCode: undefined }],
    ["invalid date", { dateTime: "invalid-date" }],
    ["past date", { dateTime: "2020-01-01T10:00:00.000Z" }],
    ["negative price", { ticketPrice: -100 }],
    ["fractional price", { ticketPrice: 10.5 }],
    ["negative seats", { seatsAvailable: -1 }],
    ["fractional seats", { seatsAvailable: 2.5 }],
    ["string seats", { seatsAvailable: "100" }],
    ["unexpected property", { totalSeats: 500 }],
  ])("should reject creation with %s", async (_case, overrides) => {
    const admin = await loginAs("admin");

    const response = await createEvent(admin, overrides);

    expect(response.status).toBe(400);
  });

  it("should allow free and sold-out events", async () => {
    const admin = await loginAs("admin");

    const response = await createEvent(admin, {
      ticketPrice: 0,
      seatsAvailable: 0,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.seatsAvailable).toBe(0);
  });
});

describe("Event retrieval and search", () => {
  it("should return only upcoming events sorted by date", async () => {
    const admin = await loginAs("admin");

    const first = await createEvent(admin, {
      eventCode: "LATER",
      dateTime: futureDate(10),
    });

    const second = await createEvent(admin, {
      eventCode: "EARLIER",
      dateTime: futureDate(2),
    });

    const past = await createEvent(admin, {
      eventCode: "PAST",
    });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(past.status).toBe(201);

    await mongoose.connection.collection("events").updateOne(
      {
        _id: new mongoose.Types.ObjectId(past.body.data.id),
      },
      {
        $set: { dateTime: new Date("2020-01-01") },
      }
    );

    const response = await admin.agent.get("/api/events");

    expect(response.status).toBe(200);

    expect(
      response.body.data.map(
        (event: { eventCode: string }) => event.eventCode
      )
    ).toEqual(["EARLIER", "LATER"]);
  });

  it("should reject unauthenticated event retrieval", async () => {
    const response = await request(app).get("/api/events");

    expect(response.status).toBe(401);
  });

  it("should combine search filters using AND conditions", async () => {
    const admin = await loginAs("admin");

    expect(
      (await createEvent(admin, {
        eventCode: "TECH001",
        name: "React Conference",
        venue: "Hyderabad",
        category: "Technology",
        ticketPrice: 50000,
      })).status
    ).toBe(201);

    expect(
      (await createEvent(admin, {
        eventCode: "MUSIC001",
        name: "Music Festival",
        venue: "Hyderabad",
        category: "Music",
        ticketPrice: 100000,
      })).status
    ).toBe(201);

    const response = await admin.agent
      .get("/api/events/search")
      .query({
        name: "react",
        venue: "hyderabad",
        category: "technology",
        minPrice: 10000,
        maxPrice: 60000,
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].eventCode).toBe("TECH001");
  });

  it("should filter events within an inclusive date range", async () => {
    const admin = await loginAs("admin");
    const dateTime = futureDate(5);

    expect(
      (await createEvent(admin, { dateTime })).status
    ).toBe(201);

    expect(
      (await createEvent(admin, {
        eventCode: "LATER",
        dateTime: futureDate(20),
      })).status
    ).toBe(201);

    const response = await admin.agent
      .get("/api/events/search")
      .query({
        startDate: dateTime,
        endDate: dateTime,
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  it("should return an empty array when no events match", async () => {
    const user = await loginAs("user");

    const response = await user.agent
      .get("/api/events/search")
      .query({ name: "Nonexistent Event" });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  it.each([
    { minPrice: 1000, maxPrice: 500 },
    { minPrice: -1 },
    { minPrice: "invalid" },
    { startDate: "invalid" },
    { startDate: "2030-02-01", endDate: "2030-01-01" },
  ])("should reject invalid search filters: %j", async (query) => {
    const user = await loginAs("user");

    const response = await user.agent
      .get("/api/events/search")
      .query(query);

    expect(response.status).toBe(400);
  });
});

describe("Event updates and deletion", () => {
  it("should allow an admin to update event details", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const response = await admin.agent
      .put(`/api/events/${created.body.data.id}`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({
        name: "Updated Conference",
        ticketPrice: 75000,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe("Updated Conference");
    expect(response.body.data.ticketPrice).toBe(75000);
    expect(response.body.data.seatsAvailable).toBe(100);
  });

  it("should reject direct modification of seat availability", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const response = await admin.agent
      .put(`/api/events/${created.body.data.id}`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({ seatsAvailable: 500 });

    expect(response.status).toBe(400);
  });

  it("should reject updating an event to a duplicate code", async () => {
    const admin = await loginAs("admin");

    expect((await createEvent(admin)).status).toBe(201);

    const second = await createEvent(admin, {
      eventCode: "TECH002",
    });

    expect(second.status).toBe(201);

    const response = await admin.agent
      .put(`/api/events/${second.body.data.id}`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({ eventCode: "tech001" });

    expect(response.status).toBe(409);
  });

  it("should allow an admin to delete an event without bookings", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const response = await admin.agent
      .delete(`/api/events/${created.body.data.id}`)
      .set("X-CSRF-Token", admin.csrfToken);

    expect(response.status).toBe(204);

    const events = await admin.agent.get("/api/events");

    expect(events.body.data).toEqual([]);
  });

  it("should return 404 when updating a nonexistent event", async () => {
    const admin = await loginAs("admin");

    const response = await admin.agent
      .put(`/api/events/${new mongoose.Types.ObjectId()}`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(404);
  });

  it("should reject malformed event IDs", async () => {
    const admin = await loginAs("admin");

    const response = await admin.agent
      .delete("/api/events/invalid-id")
      .set("X-CSRF-Token", admin.csrfToken);

    expect(response.status).toBe(400);
  });

  it.each(["put", "delete"] as const)(
    "should reject event %s operations by regular users",
    async (method) => {
      const user = await loginAs("user");

      const response = await user.agent[method](
        `/api/events/${new mongoose.Types.ObjectId()}`
      )
        .set("X-CSRF-Token", user.csrfToken)
        .send({ name: "Unauthorized update" });

      expect(response.status).toBe(403);
    }
  );
});

describe("POST /api/events/:id/add-seats", () => {
  it("should increase both total and available seats", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const response = await admin.agent
      .post(`/api/events/${created.body.data.id}/add-seats`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.data.totalSeats).toBe(150);
    expect(response.body.data.seatsAvailable).toBe(150);
  });

  it.each([0, -1, 1.5, "10", null])(
    "should reject invalid seat quantity: %s",
    async (seats) => {
      const admin = await loginAs("admin");
      const created = await createEvent(admin);

      expect(created.status).toBe(201);

      const response = await admin.agent
        .post(`/api/events/${created.body.data.id}/add-seats`)
        .set("X-CSRF-Token", admin.csrfToken)
        .send({ seats });

      expect(response.status).toBe(400);
    }
  );

  it("should reject adding seats by a regular user", async () => {
    const user = await loginAs("user");

    const response = await user.agent
      .post(`/api/events/${new mongoose.Types.ObjectId()}/add-seats`)
      .set("X-CSRF-Token", user.csrfToken)
      .send({ seats: 10 });

    expect(response.status).toBe(403);
  });

  it("should handle concurrent seat additions without losing updates", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const id = created.body.data.id;

    const responses = await Promise.all(
      [20, 30].map((seats) =>
        admin.agent
          .post(`/api/events/${id}/add-seats`)
          .set("X-CSRF-Token", admin.csrfToken)
          .send({ seats })
      )
    );

    expect(responses.every((res) => res.status === 200)).toBe(true);

    const events = await admin.agent.get("/api/events");

    expect(events.body.data[0].totalSeats).toBe(150);
    expect(events.body.data[0].seatsAvailable).toBe(150);
  });
});

describe("Event booking dependency protection", () => {
  it.each(["confirmed", "cancelled"] as const)(
    "should prevent deleting an event with a %s booking",
    async (status) => {
      const admin = await loginAs("admin");
      const created = await createEvent(admin);

      expect(created.status).toBe(201);

      const eventId = created.body.data.id;

      await Booking.create({
        userId: admin.userId,
        eventId,
        tickets: 2,
        unitPrice: 50000,
        totalPrice: 100000,
        status,
        cancelledAt:
          status === "cancelled" ? new Date() : null,
      });

      const response = await admin.agent
        .delete(`/api/events/${eventId}`)
        .set("X-CSRF-Token", admin.csrfToken);

      expect(response.status).toBe(409);
      expect(response.body.code).toBe("EVENT_HAS_BOOKINGS");

      expect(await Event.findById(eventId)).not.toBeNull();
    }
  );

  it("should prevent rescheduling an event with bookings", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const eventId = created.body.data.id;

    await Booking.create({
      userId: admin.userId,
      eventId,
      tickets: 1,
      unitPrice: 50000,
      totalPrice: 50000,
      status: "confirmed",
    });

    const response = await admin.agent
      .put(`/api/events/${eventId}`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({ dateTime: futureDate(30) });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("EVENT_HAS_BOOKINGS");
  });

  it("should reject adding seats to an event that has started", async () => {
    const admin = await loginAs("admin");
    const created = await createEvent(admin);

    expect(created.status).toBe(201);

    const eventId = created.body.data.id;

    await Event.findByIdAndUpdate(eventId, {
      dateTime: new Date("2020-01-01"),
    });

    const response = await admin.agent
      .post(`/api/events/${eventId}/add-seats`)
      .set("X-CSRF-Token", admin.csrfToken)
      .send({ seats: 50 });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("EVENT_ALREADY_STARTED");

    const event = await Event.findById(eventId);

    expect(event?.seatsAvailable).toBe(100);
  });
});