import {
    connectDatabase,
    disconnectDatabase,
} from "../config/database";

import { provisionAdmin } from "../services/admin.service";

const seedAdmin = async (): Promise<void> => {
  try {
    const name = process.env.ADMIN_NAME || "Administrator";
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error(
        "Administrator credentials are required"
      );
    }

    await connectDatabase();

    await provisionAdmin({
      name,
      email,
      password,
    });

    console.log(
      "Administrator account is ready"
    );
  } catch {
    console.error(
      "Administrator provisioning failed. Check configuration and account conflicts."
    );

    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

void seedAdmin();