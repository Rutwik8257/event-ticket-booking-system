
import { describe, expect, it } from "@jest/globals";
import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../../src/app";
import { User } from "../../src/models/user.model";

describe("POST /api/auth/register", () => {
  // Existing registration test (unchanged)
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

  // Test 1: Verify database persistence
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

  // Test 2: Verify password hashing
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

  // Test 3: Prevent sensitive information exposure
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

  // Test 4: Exclude password hash from normal queries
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
});
