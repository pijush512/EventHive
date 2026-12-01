import { pool } from "../../config/db";
import { AppError } from "../../utils/app-error";
import type { ICreateBookingPayload } from "./booking.interface";

export const createBookingService = async (
  attendeeId: number,
  payload: ICreateBookingPayload,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id, title, price, available_seats, organizer_id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [payload.event_id],
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }

    if (new Date(event.date).getTime() < Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already passed",
      );
    }

    if (event.available_seats < payload.tickets_booked) {
      throw new AppError(
        400,
        `Only ${event.available_seats} seat(s) available for this event`,
      );
    }

    const totalPrice = (Number(event.price) * payload.tickets_booked).toFixed(
      2,
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [payload.event_id, attendeeId, payload.tickets_booked, totalPrice],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payload.tickets_booked, payload.event_id],
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getBookingsService = async (userId: number, _role: string) => {
  const result = await pool.query(
    `SELECT
       b.id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event
     FROM bookings b
     JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows;
};

export const cancelBookingService = async (
  bookingId: number,
  attendeeId: number,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `SELECT
         b.id,
         b.event_id,
         b.attendee_id,
         b.tickets_booked,
         b.total_price,
         b.status,
         e.date AS event_date
       FROM bookings b
       JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId],
    );

    if (bookingResult.rowCount === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = bookingResult.rows[0];

    if (Number(booking.attendee_id) !== attendeeId) {
      throw new AppError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    if (new Date(booking.event_date).getTime() < Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel a booking after the event has already passed",
      );
    }

    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId],
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");
    return updatedBookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
