import app from "./app";
import {
  connectDatabase,
  disconnectDatabase,
} from "./config/database";
import { env } from "./config/env";
import { Booking } from "./models/booking.model";
import { Event } from "./models/event.model";
import { User } from "./models/user.model";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    // Initialize MongoDB indexes before accepting requests
    await Promise.all([
  User.init(),
  Event.init(),
  Booking.init(),
]);

    const server = app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });

    const shutdown = (): void => {
      server.close(async () => {
        try {
          await disconnectDatabase();
          process.exit(0);
        } catch {
          process.exit(1);
        }
      });
    };

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  } catch {
    console.error(
      "Failed to start the server. Check database and environment configuration."
    );

    process.exit(1);
  }
};

void startServer();
