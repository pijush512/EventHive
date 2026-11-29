import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware.js";
import {
  createEventController,
  deleteEventController,
  getAllEventsController,
  getEventByIdController,
  updateEventController,
} from "./event.controller.js";

const router = Router();

router.get("/", getAllEventsController);
router.get("/:id", getEventByIdController);

router.post("/", authenticate, authorize("organizer"), createEventController);

router.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  updateEventController,
);

router.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  deleteEventController,
);

export default router;
