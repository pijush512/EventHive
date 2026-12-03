import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/app-error.js";
import {
  createEventSchema,
  eventIdParamSchema,
  updateEventSchema,
} from "./event.validation.js";
import {
  createEventService,
  deleteEventService,
  getAllEventsService,
  getEventByIdService,
  updateEventService,
} from "./event.service.js";

const parseEventId = (rawId: string | string[] | undefined): number => {
  const idValue = Array.isArray(rawId) ? rawId[0] : rawId;
  const parsed = eventIdParamSchema.safeParse({ id: idValue });
  if (!parsed.success) {
    throw new AppError(400, "Invalid event id");
  }
  return parsed.data.id;
};

export const createEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const event = await createEventService(req.user.id, parsed.data);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllEventsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;

    const events = await getAllEventsService(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

export const getEventByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = parseEventId(req.params.id);
    const event = await getEventByIdService(eventId);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const eventId = parseEventId(req.params.id);
    const parsed = updateEventSchema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    const updatedEvent = await updateEventService(
      eventId,
      req.user.id,
      parsed.data,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updatedEvent,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }

    const eventId = parseEventId(req.params.id);
    await deleteEventService(eventId, req.user.id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
}; 
