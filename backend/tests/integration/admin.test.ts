import {
    describe,
    expect,
    it
} from "@jest/globals";
import bcrypt from "bcryptjs";
import { User } from "../../src/models/user.model";
import { provisionAdmin } from "../../src/services/admin.service";
const adminInput = {
  name: "Administrator",
  email: "admin@example.com",
  password: "AdminPass123!",
};

describe("Administrator provisioning", () => {
  it("should create an administrator with a hashed password", async () => {
    await provisionAdmin(adminInput);

    const admin = await User.findOne({
      email: adminInput.email,
    }).select("+passwordHash");

    expect(admin).not.toBeNull();
    expect(admin?.role).toBe("admin");

    expect(
      await bcrypt.compare(
        adminInput.password,
        admin!.passwordHash
      )
    ).toBe(true);
  });

  it("should not create duplicate administrator accounts", async () => {
    await provisionAdmin(adminInput);
    await provisionAdmin(adminInput);

    expect(
      await User.countDocuments({
        email: adminInput.email,
      })
    ).toBe(1);
  });

  it("should not silently promote an existing regular user", async () => {
    await User.create({
      name: "Regular User",
      email: adminInput.email,
      passwordHash: await bcrypt.hash(adminInput.password, 12),
      role: "user",
    });

    await expect(
      provisionAdmin(adminInput)
    ).rejects.toMatchObject({
      code: "ADMIN_EMAIL_CONFLICT",
    });

    const user = await User.findOne({
      email: adminInput.email,
    });

    expect(user?.role).toBe("user");
  });
});