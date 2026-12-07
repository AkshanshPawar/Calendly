import type { Request, Response } from "express";
import type { ListHostBookingsQuery } from "../dtos/booking.dto.js";
import {
  cancelHostBooking as cancelHostBookingService,
  createBookingPessimistically,
  listHostBookings as listHostBookingsService,
} from "../services/booking.service.js";
import { sendSuccess } from "../utils/api-response.js";

export async function create(req: Request, res: Response) {
  const result = await createBookingPessimistically(req.userId, req.body);
  sendSuccess(res, result, 201, "Booking created successfully");
}

export async function list(req: Request, res: Response) {
  const result = await listHostBookingsService(
    req.userId,
    (req.validatedQuery ?? req.query) as ListHostBookingsQuery,
  );
  sendSuccess(res, result);
}

export async function cancel(req: Request, res: Response) {
  const { id } = req.params;
  const result = await cancelHostBookingService(req.userId, Number(id));
  sendSuccess(res, result, 200, "Booking cancelled successfully");
}
