import { Router } from "express";
import {
  cancelBookingController,
  createBookingController,
  getBookingsController,
} from "./booking.controller";
import { authenticate, authorize } from "../../middleware/auth.middleware";

const router = Router();

router.post("/", authenticate, authorize("attendee", "organizer"), createBookingController);
router.get(
  "/",
  authenticate,
  authorize("attendee", "organizer"),
  getBookingsController,
);
router.patch(
  "/:id/cancel",
  authenticate,
  authorize("attendee", "organizer"),
  cancelBookingController,
);

export default router;
