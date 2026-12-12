
import { afterAll, afterEach, beforeAll } from "@jest/globals";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import os from "node:os";

process.env.MONGOMS_MD5_CHECK = "0";
process.env.NODE_ENV = "test";
process.env.PORT = "5001";

process.env.MONGODB_URI =
  "mongodb://127.0.0.1:27017/test-placeholder";

process.env.JWT_SECRET =
  "test-jwt-secret-not-for-production-use";

process.env.JWT_EXPIRES_IN = "1h";

process.env.CSRF_SECRET =
  "test-csrf-secret-not-for-production-use";

process.env.CLIENT_URL = "http://localhost:5173";

let replicaSet: MongoMemoryReplSet | undefined;

beforeAll(async () => {
  replicaSet = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: "wiredTiger",
    },
  });
  // Explicit OS runtime adapter resolves MongoDB client
// metadata initialization issues in the Jest environment.

  await mongoose.connect(replicaSet.getUri(), {
    dbName: "event_ticket_booking_test",
    serverSelectionTimeoutMS: 10000,
    runtimeAdapters: {
      os,
    },
  });
});

afterEach(async () => {
  const collections = mongoose.connection.collections;

  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  try {
    await mongoose.disconnect();
  } finally {
    await replicaSet?.stop();
  }
});
