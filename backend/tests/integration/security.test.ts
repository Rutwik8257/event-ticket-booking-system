import {
    describe,
    expect,
    it
} from "@jest/globals";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";

import app from "../../src/app";
import { env } from "../../src/config/env";
import { authenticate } from "../../src/middleware/auth.middleware";
import { errorHandler } from "../../src/middleware/error.middleware";
import { createAuthRateLimiter } from "../../src/middleware/rateLimit.middleware";
import { User } from "../../src/models/user.model";

const credentials = {
  email: "security@example.com",
  password: "SecurePass123!",
};

const createUser = async (role: "user" | "admin" = "user") => {
  return User.create({
    name: "Security Test User",
    email: credentials.email,
    passwordHash: await bcrypt.hash(credentials.password, 12),
    role,
  });
};

const createCookie = (userId: string) => {
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    algorithm: "HS256",
    expiresIn: "1h",
  });

  return `access_token=${token}`;
};
describe("CSRF protection", () => {
  it("should reject login requests from untrusted origins", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Origin", "https://malicious.example")
      .send(credentials);

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("INVALID_ORIGIN");
  });

  it("should reject registration from untrusted origins", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .set("Origin", "https://malicious.example")
      .send({
        name: "Security User",
        ...credentials,
      });

    expect(response.status).toBe(403);
    expect(await User.countDocuments()).toBe(0);
  });

  it("should issue a CSRF token to authenticated users", async () => {
    const user = await createUser();

    const response = await request(app)
      .get("/api/auth/csrf-token")
      .set("Cookie", createCookie(user._id.toString()));

    expect(response.status).toBe(200);
    expect(response.body.data.csrfToken).toEqual(
      expect.any(String)
    );
  });

  it("should reject CSRF token requests without authentication", async () => {
    const response = await request(app)
      .get("/api/auth/csrf-token");

    expect(response.status).toBe(401);
  });

  it("should reject authenticated logout without a CSRF token", async () => {
    const user = await createUser();

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", createCookie(user._id.toString()));

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("INVALID_CSRF_TOKEN");
  });

  it("should reject an invalid CSRF token", async () => {
    const user = await createUser();

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", createCookie(user._id.toString()))
      .set("X-CSRF-Token", "invalid-token");

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("INVALID_CSRF_TOKEN");
  });

  it("should allow logout with a valid CSRF token", async () => {
    const user = await createUser();
    const cookie = createCookie(user._id.toString());

    const csrfResponse = await request(app)
      .get("/api/auth/csrf-token")
      .set("Cookie", cookie);

    expect(csrfResponse.status).toBe(200);

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", cookie)
      .set("X-CSRF-Token", csrfResponse.body.data.csrfToken);

    expect(response.status).toBe(200);
  });

  it("should reject a CSRF token issued for another session", async () => {
    const firstUser = await createUser();

    const secondUser = await User.create({
      name: "Second User",
      email: "second@example.com",
      passwordHash: await bcrypt.hash(credentials.password, 12),
      role: "user",
    });

    const csrfResponse = await request(app)
      .get("/api/auth/csrf-token")
      .set("Cookie", createCookie(firstUser._id.toString()));

    expect(csrfResponse.status).toBe(200);

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", createCookie(secondUser._id.toString()))
      .set("X-CSRF-Token", csrfResponse.body.data.csrfToken);

    expect(response.status).toBe(403);
  });
});
describe("Role-based access control", () => {
  const createTestApp = () => {
    const testApp = express();

    testApp.use(cookieParser());

    // Load the middleware when the test runs.
    const { authorize } = require(
      "../../src/middleware/role.middleware"
    );

    testApp.get(
      "/admin",
      authenticate,
      authorize("admin"),
      (_req: express.Request, res: express.Response) => {
        res.status(200).json({ success: true });
      }
    );

    testApp.use(errorHandler);

    return testApp;
  };

  it("should reject unauthenticated requests", async () => {
    const response = await request(createTestApp())
      .get("/admin");

    expect(response.status).toBe(401);
  });

  it("should reject regular users from admin endpoints", async () => {
    const user = await createUser("user");

    const response = await request(createTestApp())
      .get("/admin")
      .set("Cookie", createCookie(user._id.toString()));

    expect(response.status).toBe(403);
    expect(response.body.code).toBe("FORBIDDEN");
  });

  it("should allow administrators to access admin endpoints", async () => {
    const admin = await createUser("admin");

    const response = await request(createTestApp())
      .get("/admin")
      .set("Cookie", createCookie(admin._id.toString()));

    expect(response.status).toBe(200);
  });

  it("should use the current database role instead of an outdated role", async () => {
    const admin = await createUser("admin");
    const cookie = createCookie(admin._id.toString());

    await User.updateOne(
      { _id: admin._id },
      { role: "user" }
    );

    const response = await request(createTestApp())
      .get("/admin")
      .set("Cookie", cookie);

    expect(response.status).toBe(403);
  });
});
describe("Authentication rate limiting", () => {
  it("should reject requests exceeding the configured limit", async () => {
    const testApp = express();

    testApp.post(
      "/login",
      createAuthRateLimiter(3),
      (_req, res) => {
        res.status(401).json({
          success: false,
        });
      }
    );

    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await request(testApp).post("/login");

      expect(response.status).toBe(401);
    }

    const response = await request(testApp).post("/login");

    expect(response.status).toBe(429);
    expect(response.body.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(response.headers["retry-after"]).toBeDefined();
  });
});