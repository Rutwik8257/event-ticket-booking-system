import { describe, expect, it } from "@jest/globals";
import mongoose from "mongoose";

describe("Database testing environment", () => {
  it("should connect to the isolated test database", () => {
    expect(mongoose.connection.readyState).toBe(1);

    expect(mongoose.connection.name).toBe(
      "event_ticket_booking_test"
    );
  });

  it("should support transaction rollback", async () => {
    const database = mongoose.connection.db;

    if (!database) {
      throw new Error("Test database is not connected");
    }

    const collection = database.collection("transaction_checks");

    await collection.insertOne({ value: 1 });

    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      await collection.updateOne(
        { value: 1 },
        { $set: { value: 2 } },
        { session }
      );

      await session.abortTransaction();

      const document = await collection.findOne({ value: 1 });

      expect(document).not.toBeNull();

      expect(
        await collection.countDocuments({ value: 2 })
      ).toBe(0);
    } finally {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }

      await session.endSession();
    }
  });
});
