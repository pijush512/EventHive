import type { NextFunction, Request, Response } from "express";
// import AppError from "../../utils/AppError";
import { createBookingSchema } from "./booking.validation";
import {
  cancelBookingService,
  createBookingService,
  getBookingsService,
} from "./booking.service";
import { AppError } from "../../utils/app-error";

export const createBookingController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.issues[0]?.message || "Invalid booking payload",
      );
    }

    const booking = await createBookingService(req.user!.id, parsed.data);

    res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export const getBookingsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookings = await getBookingsService(req.user!.id, req.user!.role);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBookingController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError(400, "Invalid booking ID");
    }

    const booking = await cancelBookingService(bookingId, req.user!.id);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};
