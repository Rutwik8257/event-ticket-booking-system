import { Router } from "express";

import {
    cancelBooking,
    getMyBookings,
} from "../controllers/booking.controller";

import {
    authenticate,
} from "../middleware/auth.middleware";

import {
    verifyCsrf,
} from "../middleware/csrf.middleware";

const router = Router();

router.use(authenticate);

router.get("/me", getMyBookings);

router.post(
  "/:id/cancel",
  verifyCsrf,
  cancelBooking
);

export default router;