
import {
    beforeAll,
    describe,
    expect,
    it,
} from "@jest/globals";
import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../../src/app";
import { User } from "../../src/models/user.model";

describe("POST /api/auth/register", () => {
  beforeAll(async () => {
    await User.init();
  });

  const validUser = {
    name: "Test User",
    email: "test@example.com",
    password: "SecurePass123!",
  };

  // Existing test 1: Successful registration
  it("should register a user with valid details", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "SecurePass123!",
      });

    console.log("STATUS:", response.status);
    console.log("BODY:", response.body);

    expect(response.status).toBe(201);

    expect(response.body).toEqual({
      success: true,
      message: "User registered successfully",
      data: {
        id: expect.any(String),
        name: "Test User",
        email: "test@example.com",
        role: "user",
      },
    });
  });

  // Existing test 2: Verify database persistence
  it("should persist the registered user in the database", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "SecurePass123!",
      });

    expect(response.status).toBe(201);

    const user = await User.findOne({
      email: "test@example.com",
    });

    expect(user).not.toBeNull();
    expect(user?.name).toBe("Test User");
    expect(user?.email).toBe("test@example.com");
    expect(user?.role).toBe("user");

    expect(user?._id.toString()).toBe(
      response.body.data.id
    );
  });

  // Existing test 3: Verify password hashing
  it("should securely hash the password before storing it", async () => {
    const password = "SecurePass123!";

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password,
      });

    expect(response.status).toBe(201);

    const user = await User.findOne({
      email: "test@example.com",
    }).select("+passwordHash");

    expect(user).not.toBeNull();

    if (!user) {
      throw new Error("Registered user was not found");
    }

    expect(user.passwordHash).toBeDefined();
    expect(user.passwordHash).not.toBe(password);

    const isPasswordValid = await bcrypt.compare(
      password,
      user.passwordHash
    );

    expect(isPasswordValid).toBe(true);
  });

  // Existing test 4: Prevent sensitive information exposure
  it("should not expose sensitive password information in the response", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "SecurePass123!",
      });

    expect(response.status).toBe(201);

    expect(response.body.data).not.toHaveProperty(
      "password"
    );

    expect(response.body.data).not.toHaveProperty(
      "passwordHash"
    );
  });

  // Existing test 5: Exclude password hash from normal queries
  it("should exclude the password hash from normal database queries", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "SecurePass123!",
      });

    expect(response.status).toBe(201);

    const user = await User.findOne({
      email: "test@example.com",
    });

    expect(user).not.toBeNull();
    expect(user?.passwordHash).toBeUndefined();
  });

  // Test 6: Input validation and privilege escalation
  it.each([
    ["missing name", { name: undefined }],
    ["empty name", { name: "" }],
    ["whitespace-only name", { name: "   " }],
    ["name exceeding maximum length", { name: "a".repeat(101) }],
    ["missing email", { email: undefined }],
    ["invalid email", { email: "invalid-email" }],
    ["missing password", { password: undefined }],
    ["short password", { password: "1234567" }],
    ["password exceeding 72 bytes", { password: "a".repeat(73) }],
    ["non-string password", { password: 12345678 }],
    ["admin role injection", { role: "admin" }],
    ["unexpected field", { isAdmin: true }],
  ])(
    "should reject registration with %s",
    async (_case, overrides) => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          ...overrides,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("VALIDATION_ERROR");

      expect(await User.countDocuments()).toBe(0);
    }
  );

  // Test 7: Email normalization and name trimming
  it("should normalize email and trim the user's name", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser,
        name: "  Test User  ",
        email: "  TEST@EXAMPLE.COM  ",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe("Test User");
    expect(response.body.data.email).toBe("test@example.com");

    const user = await User.findOne({
      email: "test@example.com",
    });

    expect(user).not.toBeNull();
    expect(user?.name).toBe("Test User");
  });

  // Test 8: Duplicate email handling
  it.each([
    "test@example.com",
    "TEST@EXAMPLE.COM",
    "  test@example.com  ",
  ])(
    "should reject duplicate email: %s",
    async (email) => {
      const firstResponse = await request(app)
        .post("/api/auth/register")
        .send(validUser);

      expect(firstResponse.status).toBe(201);

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          ...validUser,
          email,
        });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe("EMAIL_ALREADY_EXISTS");

      expect(await User.countDocuments()).toBe(1);
    }
  );

  // Test 9: Concurrent registration
  it("should prevent concurrent registrations with the same email", async () => {
    const responses = await Promise.all([
      request(app)
        .post("/api/auth/register")
        .send(validUser),

      request(app)
        .post("/api/auth/register")
        .send(validUser),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    expect(await User.countDocuments()).toBe(1);
  });
});
