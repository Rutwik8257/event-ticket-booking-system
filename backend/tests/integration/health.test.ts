import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import app from "../../src/app";


describe("Health check API", () => {
  it("should return 200 and indicate that the API is running", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "API is running",
    });
  });
});