
import {
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
} from "@jest/globals";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../../src/app";
import { env } from "../../src/config/env";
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

describe("POST /api/auth/login", () => {
  const credentials = {
    email: "login@example.com",
    password: "SecurePass123!",
  };

  beforeEach(async () => {
    await User.create({
      name: "Login User",
      email: credentials.email,
      passwordHash: await bcrypt.hash(credentials.password, 12),
      role: "user",
    });
  });

  it("should log in with valid credentials and set an HttpOnly cookie", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send(credentials);

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      success: true,
      message: "Login successful",
      data: {
        id: expect.any(String),
        name: "Login User",
        email: credentials.email,
        role: "user",
      },
    });

    const cookies = response.headers["set-cookie"];

const cookieArray = cookies
  ? Array.isArray(cookies)
    ? cookies
    : [cookies]
  : undefined;

expect(cookieArray).toBeDefined();

const cookie = cookieArray?.find((value) =>
  value.startsWith("access_token=")
);

    expect(cookie).toBeDefined();
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");

    const token = cookie!
      .split(";")[0]
      .substring("access_token=".length);

    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    }) as jwt.JwtPayload;

    expect(payload.sub).toBe(response.body.data.id);
    expect(payload.exp).toBeDefined();
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        ...credentials,
        password: "WrongPassword123!",
      });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("INVALID_CREDENTIALS");
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("should reject an unregistered email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        ...credentials,
        email: "unknown@example.com",
      });

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("INVALID_CREDENTIALS");
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it.each([
    ["missing email", { email: undefined }],
    ["invalid email", { email: "invalid-email" }],
    ["missing password", { password: undefined }],
    ["empty password", { password: "" }],
    ["invalid password type", { password: 12345678 }],
    ["unexpected role", { role: "admin" }],
  ])(
    "should reject login with %s",
    async (_case, overrides) => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          ...credentials,
          ...overrides,
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("VALIDATION_ERROR");
    }
  );

  it("should normalize the email during login", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        ...credentials,
        email: "  LOGIN@EXAMPLE.COM  ",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.email).toBe(credentials.email);
  });
});

describe("GET /api/auth/me", () => {
  const credentials = {
    email: "current@example.com",
    password: "SecurePass123!",
  };

  beforeEach(async () => {
    await User.create({
      name: "Current User",
      email: credentials.email,
      passwordHash: await bcrypt.hash(credentials.password, 12),
      role: "user",
    });
  });

  it("should return the authenticated user's details", async () => {
    const agent = request.agent(app);

    const loginResponse = await agent
      .post("/api/auth/login")
      .send(credentials);

    expect(loginResponse.status).toBe(200);

    const response = await agent.get("/api/auth/me");

    expect(response.status).toBe(200);

    expect(response.body.data).toEqual({
      id: loginResponse.body.data.id,
      name: "Current User",
      email: credentials.email,
      role: "user",
    });
  });

  it("should reject requests without an authentication cookie", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("UNAUTHENTICATED");
  });

  it("should reject an invalid JWT", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", "access_token=invalid-token");

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("INVALID_TOKEN");
  });

  it("should reject an expired JWT", async () => {
    const user = await User.findOne({
      email: credentials.email,
    });

    expect(user).not.toBeNull();

    const token = jwt.sign({}, env.JWT_SECRET, {
      subject: user!._id.toString(),
      algorithm: "HS256",
      expiresIn: -1,
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", `access_token=${token}`);

    expect(response.status).toBe(401);
    expect(response.body.code).toBe("INVALID_TOKEN");
  });

  it("should reject authentication if the user no longer exists", async () => {
    const agent = request.agent(app);

    const loginResponse = await agent
      .post("/api/auth/login")
      .send(credentials);

    expect(loginResponse.status).toBe(200);

    await User.deleteOne({
      email: credentials.email,
    });

    const response = await agent.get("/api/auth/me");

    expect(response.status).toBe(401);
  });
});

describe("POST /api/auth/logout", () => {
  
it("should clear the authentication cookie and log out the user", async () => {
  const agent = request.agent(app);

  const credentials = {
    email: "logout@example.com",
    password: "SecurePass123!",
  };

  await User.create({
    name: "Logout User",
    email: credentials.email,
    passwordHash: await bcrypt.hash(credentials.password, 12),
    role: "user",
  });

  const loginResponse = await agent
    .post("/api/auth/login")
    .send(credentials);

  expect(loginResponse.status).toBe(200);

  // Obtain CSRF token before logout
  const csrfResponse = await agent.get(
    "/api/auth/csrf-token"
  );

  expect(csrfResponse.status).toBe(200);

  const csrfToken = csrfResponse.body.data.csrfToken;

  // Logout with CSRF protection
  const response = await agent
    .post("/api/auth/logout")
    .set("X-CSRF-Token", csrfToken);

  expect(response.status).toBe(200);
  expect(response.body.message).toBe("Logout successful");

  const cookies = response.headers["set-cookie"];

  const cookieArray = cookies
    ? Array.isArray(cookies)
      ? cookies
      : [cookies]
    : undefined;

  expect(cookieArray).toBeDefined();

  expect(
    cookieArray?.some((cookie) =>
      cookie.startsWith("access_token=;")
    )
  ).toBe(true);

  const protectedResponse = await agent.get("/api/auth/me");

  expect(protectedResponse.status).toBe(401);
});


  it("should allow logout without an active session", async () => {
    const response = await request(app)
      .post("/api/auth/logout");

    expect(response.status).toBe(200);
  });

  it("should clear an expired authentication cookie", async () => {
    const expiredToken = jwt.sign(
      {},
      process.env.JWT_SECRET!,
      {
        subject: "507f1f77bcf86cd799439011",
        algorithm: "HS256",
        expiresIn: -60,
      }
    );

    const response = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", `access_token=${expiredToken}`);

    expect(response.status).toBe(200);

    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([
        expect.stringContaining("access_token=;"),
      ])
    );
  });
});
