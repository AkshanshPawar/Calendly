import { Router } from "express";
import {
  createPublicBooking,
  getPublicEventSlots,
  getPublicEventType,
  getPublicHostProfile,
} from "../controllers/event-type.controller.js";
import { createBookingSchema } from "../dtos/booking.dto.js";
import { validate } from "../middlewares/validate.js";

export const publicEventRouter: Router = Router();

publicEventRouter.get("/users/:userId", getPublicHostProfile);
publicEventRouter.get("/users/:userId/event-types/:slug", getPublicEventType);
publicEventRouter.get("/users/:userId/event-types/:slug/slots", getPublicEventSlots);
publicEventRouter.post(
  "/users/:userId/event-types/:slug/bookings",
  validate(createBookingSchema),
  createPublicBooking,
);