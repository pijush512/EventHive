
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/server.ts
var import_dotenv2 = __toESM(require("dotenv"), 1);

// src/app.ts
var import_express4 = __toESM(require("express"), 1);

// src/utils/app-error.ts
var AppError = class _AppError extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, _AppError.prototype);
  }
};

// src/middleware/error.middleware.ts
var notFoundHandler = (req, res, next) => {
  next(new AppError(404, `Route ${req.originalUrl} not found`));
};
var globalErrorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...err.errors ? { errors: err.errors } : {}
    });
    return;
  }
  console.error("Unhandled Error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.service.ts
var import_bcrypt = __toESM(require("bcrypt"), 1);
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);

// src/config/db.ts
var import_pg = require("pg");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not defined in .env file");
}
var pool = new import_pg.Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

// src/modules/auth/auth.service.ts
var signToken = (payload) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined in .env");
  }
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return import_jsonwebtoken.default.sign(payload, jwtSecret, { expiresIn });
};
var signupUser = async (payload) => {
  const normalizedEmail = payload.email.toLowerCase();
  const role = payload.role ?? "attendee";
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [normalizedEmail]
  );
  if (existingUser.rowCount && existingUser.rowCount > 0) {
    throw new AppError(409, "Email is already registered");
  }
  const hashedPassword = await import_bcrypt.default.hash(payload.password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [payload.name, normalizedEmail, hashedPassword, role]
  );
  return result.rows[0];
};
var loginUser = async (payload) => {
  const normalizedEmail = payload.email.toLowerCase();
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [normalizedEmail]
  );
  const userWithPassword = result.rows[0];
  if (!userWithPassword) {
    throw new AppError(401, "Invalid email or password");
  }
  const isPasswordValid = await import_bcrypt.default.compare(
    payload.password,
    userWithPassword.password
  );
  if (!isPasswordValid) {
    throw new AppError(401, "Invalid email or password");
  }
  const { password: _password, ...user } = userWithPassword;
  const token = signToken({ id: user.id, role: user.role });
  return { user, token };
};

// src/modules/auth/auth.validation.ts
var import_zod = require("zod");
var signupSchema = import_zod.z.object({
  name: import_zod.z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: import_zod.z.string().trim().email("Valid email is required"),
  password: import_zod.z.string().min(6, "Password must be at least 6 characters"),
  role: import_zod.z.enum(["attendee", "organizer"]).optional().default("attendee")
});
var loginSchema = import_zod.z.object({
  email: import_zod.z.string().trim().email("Valid email is required"),
  password: import_zod.z.string().min(1, "Password is required")
});

// src/modules/auth/auth.controller.ts
var signupController = async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
      return;
    }
    const data = await signupUser(parsed.data);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data
    });
  } catch (error) {
    next(error);
  }
};
var loginController = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
      return;
    }
    const data = await loginUser(parsed.data);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data
    });
  } catch (error) {
    next(error);
  }
};

// src/middleware/auth.middleware.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var authenticate = (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.trim()) {
      throw new AppError(401, "Authorization token is missing or invalid");
    }
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
    if (!token) {
      throw new AppError(401, "Authorization token is missing");
    }
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not defined in .env");
    }
    const decoded = import_jsonwebtoken2.default.verify(token, jwtSecret);
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(401, "Invalid or expired token"));
  }
};
var authorize = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError(401, "Unauthorized"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, "Forbidden: you do not have permission"));
      return;
    }
    next();
  };
};

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", signupController);
router.post("/login", loginController);
var auth_route_default = router;

// src/modules/events/event.route.ts
var import_express2 = require("express");

// src/modules/events/event.validation.ts
var import_zod2 = require("zod");
var eventIdParamSchema = import_zod2.z.object({
  id: import_zod2.z.string().regex(/^\d+$/, "Event id must be a positive integer").transform(Number)
});
var createEventSchema = import_zod2.z.object({
  title: import_zod2.z.string().trim().min(1, "Title is required"),
  description: import_zod2.z.string().trim().min(1, "Description is required"),
  category: import_zod2.z.string().trim().min(1, "Category is required"),
  date: import_zod2.z.string().trim().min(1, "Date is required").refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Invalid date format"
  }),
  location: import_zod2.z.string().trim().min(1, "Location is required"),
  total_seats: import_zod2.z.number().int("total_seats must be an integer").positive("total_seats must be greater than 0"),
  price: import_zod2.z.number().min(0, "price must be 0 or greater").refine((val) => Number.isFinite(val), {
    message: "Invalid price"
  })
});
var updateEventSchema = import_zod2.z.object({
  title: import_zod2.z.string().trim().min(1, "Title cannot be empty").optional(),
  description: import_zod2.z.string().trim().min(1, "Description cannot be empty").optional(),
  category: import_zod2.z.string().trim().min(1, "Category cannot be empty").optional(),
  date: import_zod2.z.string().trim().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Invalid date format"
  }).optional(),
  location: import_zod2.z.string().trim().min(1, "Location cannot be empty").optional(),
  total_seats: import_zod2.z.number().int("total_seats must be an integer").positive("total_seats must be greater than 0").optional(),
  price: import_zod2.z.number().min(0, "price must be 0 or greater").refine((val) => Number.isFinite(val), {
    message: "Invalid price"
  }).optional()
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided for update"
});

// src/modules/events/event.service.ts
var EVENT_COLUMNS = `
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
var createEventService = async (organizerId, payload) => {
  const formattedPrice = payload.price.toFixed(2);
  const result = await pool.query(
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
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEventsService = async (search) => {
  const trimmedSearch = search?.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch}%`;
    const result2 = await pool.query(
      `
        SELECT ${EVENT_COLUMNS}
        FROM events
        WHERE title ILIKE $1 OR description ILIKE $1
        ORDER BY created_at DESC, id DESC
      `,
      [pattern]
    );
    return result2.rows;
  }
  const result = await pool.query(
    `
      SELECT ${EVENT_COLUMNS}
      FROM events
      ORDER BY created_at DESC, id DESC
    `
  );
  return result.rows;
};
var getEventByIdService = async (eventId) => {
  const eventResult = await pool.query(
    `
      SELECT ${EVENT_COLUMNS}
      FROM events
      WHERE id = $1
    `,
    [eventId]
  );
  const event = eventResult.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  const organizerResult = await pool.query(
    `
      SELECT id, name, email
      FROM users
      WHERE id = $1
    `,
    [event.organizer_id]
  );
  const organizer = organizerResult.rows[0];
  if (!organizer) {
    throw new AppError(404, "Organizer not found");
  }
  return {
    ...event,
    organizer
  };
};
var updateEventService = async (eventId, userId, payload) => {
  const existingResult = await pool.query(
    `
      SELECT ${EVENT_COLUMNS}
      FROM events
      WHERE id = $1
    `,
    [eventId]
  );
  const existingEvent = existingResult.rows[0];
  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }
  if (existingEvent.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only update your own events");
  }
  const setClauses = [];
  const values = [];
  const pushField = (column, value) => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}`);
  };
  if (payload.title !== void 0) {
    pushField("title", payload.title);
  }
  if (payload.description !== void 0) {
    pushField("description", payload.description);
  }
  if (payload.category !== void 0) {
    pushField("category", payload.category);
  }
  if (payload.date !== void 0) {
    pushField("date", payload.date);
  }
  if (payload.location !== void 0) {
    pushField("location", payload.location);
  }
  if (payload.price !== void 0) {
    pushField("price", payload.price.toFixed(2));
  }
  if (payload.total_seats !== void 0) {
    const soldResult = await pool.query(
      `
        SELECT COALESCE(SUM(tickets_booked), 0)::text AS sold_tickets
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
      `,
      [eventId]
    );
    const soldTickets = Number(soldResult.rows[0]?.sold_tickets ?? 0);
    const nextAvailableSeats = payload.total_seats - soldTickets;
    if (nextAvailableSeats < 0) {
      throw new AppError(
        400,
        "total_seats cannot be less than already confirmed tickets"
      );
    }
    pushField("total_seats", payload.total_seats);
    pushField("available_seats", nextAvailableSeats);
  }
  setClauses.push("updated_at = NOW()");
  values.push(eventId);
  const idPlaceholder = `$${values.length}`;
  const updatedResult = await pool.query(
    `
      UPDATE events
      SET ${setClauses.join(", ")}
      WHERE id = ${idPlaceholder}
      RETURNING ${EVENT_COLUMNS}
    `,
    values
  );
  return updatedResult.rows[0];
};
var deleteEventService = async (eventId, userId) => {
  const existingResult = await pool.query(
    `
      SELECT id, organizer_id
      FROM events
      WHERE id = $1
    `,
    [eventId]
  );
  const existingEvent = existingResult.rows[0];
  if (!existingEvent) {
    throw new AppError(404, "Event not found");
  }
  if (existingEvent.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only delete your own events");
  }
  const confirmedBookingsResult = await pool.query(
    `
      SELECT COUNT(*)::text AS count
      FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
    `,
    [eventId]
  );
  const confirmedCount = Number(confirmedBookingsResult.rows[0]?.count ?? 0);
  if (confirmedCount > 0) {
    throw new AppError(400, "Cannot delete event with confirmed bookings");
  }
  await pool.query(
    `
      DELETE FROM events
      WHERE id = $1
    `,
    [eventId]
  );
};

// src/modules/events/event.controller.ts
var parseEventId = (rawId) => {
  const idValue = Array.isArray(rawId) ? rawId[0] : rawId;
  const parsed = eventIdParamSchema.safeParse({ id: idValue });
  if (!parsed.success) {
    throw new AppError(400, "Invalid event id");
  }
  return parsed.data.id;
};
var createEventController = async (req, res, next) => {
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
      data: event
    });
  } catch (error) {
    next(error);
  }
};
var getAllEventsController = async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : void 0;
    const events = await getAllEventsService(search);
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events
    });
  } catch (error) {
    next(error);
  }
};
var getEventByIdController = async (req, res, next) => {
  try {
    const eventId = parseEventId(req.params.id);
    const event = await getEventByIdService(eventId);
    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};
var updateEventController = async (req, res, next) => {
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
      parsed.data
    );
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: updatedEvent
    });
  } catch (error) {
    next(error);
  }
};
var deleteEventController = async (req, res, next) => {
  try {
    if (!req.user) {
      throw new AppError(401, "Unauthorized");
    }
    const eventId = parseEventId(req.params.id);
    await deleteEventService(eventId, req.user.id);
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};

// src/modules/events/event.route.ts
var router2 = (0, import_express2.Router)();
router2.get("/", getAllEventsController);
router2.get("/:id", getEventByIdController);
router2.post("/", authenticate, authorize("organizer"), createEventController);
router2.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  updateEventController
);
router2.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  deleteEventController
);
var event_route_default = router2;

// src/modules/bookings/booking.route.ts
var import_express3 = require("express");

// src/modules/bookings/booking.validation.ts
var import_zod3 = require("zod");
var createBookingSchema = import_zod3.z.object({
  event_id: import_zod3.z.number().int().positive("Event ID must be a positive integer"),
  tickets_booked: import_zod3.z.number().int().positive("Tickets booked must be at least 1")
});

// src/modules/bookings/booking.service.ts
var createBookingService = async (attendeeId, payload) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT id, title, price, available_seats, organizer_id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [payload.event_id]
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
        "Cannot book tickets for an event that has already passed"
      );
    }
    if (event.available_seats < payload.tickets_booked) {
      throw new AppError(
        400,
        `Only ${event.available_seats} seat(s) available for this event`
      );
    }
    const totalPrice = (Number(event.price) * payload.tickets_booked).toFixed(
      2
    );
    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [payload.event_id, attendeeId, payload.tickets_booked, totalPrice]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payload.tickets_booked, payload.event_id]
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
var getBookingsService = async (userId, _role) => {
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
    [userId]
  );
  return result.rows;
};
var cancelBookingService = async (bookingId, attendeeId) => {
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
      [bookingId]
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
        "Cannot cancel a booking after the event has already passed"
      );
    }
    const updatedBookingResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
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

// src/modules/bookings/booking.controller.ts
var createBookingController = async (req, res, next) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.issues[0]?.message || "Invalid booking payload"
      );
    }
    const booking = await createBookingService(req.user.id, parsed.data);
    res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
var getBookingsController = async (req, res, next) => {
  try {
    const bookings = await getBookingsService(req.user.id, req.user.role);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings
    });
  } catch (error) {
    next(error);
  }
};
var cancelBookingController = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      throw new AppError(400, "Invalid booking ID");
    }
    const booking = await cancelBookingService(bookingId, req.user.id);
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: booking
    });
  } catch (error) {
    next(error);
  }
};

// src/modules/bookings/booking.route.ts
var router3 = (0, import_express3.Router)();
router3.post("/", authenticate, authorize("attendee"), createBookingController);
router3.get(
  "/",
  authenticate,
  authorize("attendee", "organizer"),
  getBookingsController
);
router3.patch(
  "/:id/cancel",
  authenticate,
  authorize("attendee"),
  cancelBookingController
);
var booking_route_default = router3;

// src/app.ts
var app = (0, import_express4.default)();
app.use(import_express4.default.json());
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive server is running!!",
    data: null
  });
});
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(notFoundHandler);
app.use(globalErrorHandler);
var app_default = app;

// src/server.ts
import_dotenv2.default.config();
var port = process.env.PORT || 5e3;
var main = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("database connected successfully!");
    app_default.listen(port, () => {
      console.log(`EventHive server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to database:", error);
    process.exit(1);
  }
};
main();
//# sourceMappingURL=server.cjs.map