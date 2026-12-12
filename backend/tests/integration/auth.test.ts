import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import app from "../../src/app";


describe("POST /api/auth/register", () => {
  it("should register a user with valid details", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "SecurePass123!",
      });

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
});