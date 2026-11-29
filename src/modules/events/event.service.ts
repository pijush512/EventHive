import { pool } from "../../config/db.js";
import { AppError } from "../../utils/app-error.js";
import type {
  CreateEventInput,
  EventRecord,
  EventWithOrganizer,
  UpdateEventInput,
} from "./event.interface.js";

const EVENT_COLUMNS = `
  id,
  title,
  description,
  category,
  date,
  location,
  total_seats,
  available_seats,
  price::text AS price,
  organizer_id,
  created_at,
  updated_at
`;

export const createEventService = async (
  organizerId: number,
  payload: CreateEventInput,
): Promise<EventRecord> => {
  const formattedPrice = payload.price.toFixed(2);

  const result = await pool.query<EventRecord>(
    `
      INSERT INTO events (
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING ${EVENT_COLUMNS}
    `,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.total_seats,
      formattedPrice,
      organizerId,
    ],
  );

  return result.rows[0]!;
};

export const getAllEventsService = async (
  search?: string,
): Promise<EventRecord[]> => {
  const trimmedSearch = search?.trim();

  if (trimmedSearch) {
    const pattern = `%${trimmedSearch}%`;
    const result = await pool.query<EventRecord>(
      `
        SELECT ${EVENT_COLUMNS}
        FROM events
        WHERE title ILIKE $1 OR description ILIKE $1
        ORDER BY created_at DESC, id DESC
      `,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query<EventRecord>(
    `
      SELECT ${EVENT_COLUMNS}
      FROM events
      ORDER BY created_at DESC, id DESC
    `,
  );

  return result.rows;
};

export const getEventByIdService = async (
  eventId: number,
): Promise<EventWithOrganizer> => {
  const eventResult = await pool.query<EventRecord>(
    `
      SELECT ${EVENT_COLUMNS}
      FROM events
      WHERE id = $1
    `,
    [eventId],
  );

  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  const organizerResult = await pool.query<{
    id: number;
    name: string;
    email: string;
  }>(
    `
      SELECT id, name, email
      FROM users
      WHERE id = $1
    `,
    [event.organizer_id],
  );

  const organizer = organizerResult.rows[0];
  if (!organizer) {
    throw new AppError(404, "Organizer not found");
  }

  return {
    ...event,
    organizer,
  };
};

export const updateEventService = async (
  eventId: number,
  userId: number,
  payload: UpdateEventInput,
): Promise<EventRecord> => {
  const existingResult = await pool.query<EventRecord>(
    `
      SELECT ${EVENT_COLUMNS}
      FROM events
      WHERE id = $1
    `,
    [eventId],
  );

  const existingEvent = existingResult.rows[0];
  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }

  if (existingEvent.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only update your own events");
  }

  const setClauses: string[] = [];
  const values: unknown[] = [];

  const pushField = (column: string, value: unknown) => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}`);
  };

  if (payload.title !== undefined) {
    pushField("title", payload.title);
  }
  if (payload.description !== undefined) {
    pushField("description", payload.description);
  }
  if (payload.category !== undefined) {
    pushField("category", payload.category);
  }
  if (payload.date !== undefined) {
    pushField("date", payload.date);
  }
  if (payload.location !== undefined) {
    pushField("location", payload.location);
  }
  if (payload.price !== undefined) {
    pushField("price", payload.price.toFixed(2));
  }

  if (payload.total_seats !== undefined) {
    const soldResult = await pool.query<{ sold_tickets: string }>(
      `
        SELECT COALESCE(SUM(tickets_booked), 0)::text AS sold_tickets
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
      `,
      [eventId],
    );

    const soldTickets = Number(soldResult.rows[0]?.sold_tickets ?? 0);
    const nextAvailableSeats = payload.total_seats - soldTickets;

    if (nextAvailableSeats < 0) {
      throw new AppError(
        400,
        "total_seats cannot be less than already confirmed tickets",
      );
    }

    pushField("total_seats", payload.total_seats);
    pushField("available_seats", nextAvailableSeats);
  }

  setClauses.push("updated_at = NOW()");

  values.push(eventId);
  const idPlaceholder = `$${values.length}`;

  const updatedResult = await pool.query<EventRecord>(
    `
      UPDATE events
      SET ${setClauses.join(", ")}
      WHERE id = ${idPlaceholder}
      RETURNING ${EVENT_COLUMNS}
    `,
    values,
  );

  return updatedResult.rows[0]!;
};

export const deleteEventService = async (
  eventId: number,
  userId: number,
): Promise<void> => {
  const existingResult = await pool.query<{
    id: number;
    organizer_id: number;
  }>(
    `
      SELECT id, organizer_id
      FROM events
      WHERE id = $1
    `,
    [eventId],
  );

  const existingEvent = existingResult.rows[0];
  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }

  if (existingEvent.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only delete your own events");
  }

  const confirmedBookingsResult = await pool.query<{ count: string }>(
    `
      SELECT COUNT(*)::text AS count
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
    `,
    [eventId],
  );

  const confirmedCount = Number(confirmedBookingsResult.rows[0]?.count ?? 0);
  if (confirmedCount > 0) {
    throw new AppError(
      400,
      "Cannot delete event with confirmed bookings",
    );
  }

  await pool.query(
    `
      DELETE FROM events
      WHERE id = $1
    `,
    [eventId],
  );
};