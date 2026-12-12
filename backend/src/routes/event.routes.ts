import { Router } from "express";
import { bookTickets } from "../controllers/booking.controller";
import {
    addSeats,
    createEvent,
    deleteEvent,
    getEvents,
    searchEvents,
    updateEvent,
} from "../controllers/event.controller";

import { authenticate } from "../middleware/auth.middleware";
import { verifyCsrf } from "../middleware/csrf.middleware";
import { authorize } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate);

router.get("/", getEvents);

router.get("/search", searchEvents);

router.post(
  "/",
  authorize("admin"),
  verifyCsrf,
  createEvent
);

router.put(
  "/:id",
  authorize("admin"),
  verifyCsrf,
  updateEvent
);

router.delete(
  "/:id",
  authorize("admin"),
  verifyCsrf,
  deleteEvent
);

router.post(
  "/:id/add-seats",
  authorize("admin"),
  verifyCsrf,
  addSeats
);
router.post(
  "/:id/book",
  verifyCsrf,
  bookTickets
);
export default router;