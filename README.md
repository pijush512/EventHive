EventHive API
------------------
Backend REST API for managing events and ticket bookings with role-based access (attendee and organizer).

Links
--------
Live Deployment: https://event-hive-ten-ruddy.vercel.app/

GitHub Repository: https://github.com/pijush512/EventHive

JWT Authentication Flow: https://drive.google.com/file/d/10NAkr8M-VF5nuHXkDlIzRSsyo6M8AFRS/view?usp=drive_link

SQL Injection & Parameterized Queries: https://drive.google.com/file/d/1xwUgvz0Fd_ZTEy5bpGXOz2yFVACIHtTx/view?usp=drive_link

Tech Stack
------------

Node.js, TypeScript, Express

PostgreSQL (pg), JWT, bcrypt, Zod

Setup & Run
---------------
Install dependencies:

npm install

Create a .env file using .env.example and add your credentials.

Start the server:
--------------
npm run dev


API Endpoints
----------
Auth
-------------
POST /api/v1/auth/signup — Register a user (attendee or organizer)

POST /api/v1/auth/login — Login and get JWT token

Events
------------
POST /api/v1/events — Create an event (Organizer)

GET /api/v1/events — Get all events (supports ?search=)

GET /api/v1/events/:id — Get single event details

PATCH /api/v1/events/:id — Update event (Owner Organizer)

DELETE /api/v1/events/:id — Delete event (Owner Organizer)

Bookings
----------------
POST /api/v1/bookings — Book tickets (Authenticated)

GET /api/v1/bookings — Get my bookings (Authenticated)

PATCH /api/v1/bookings/:id/cancel — Cancel booking (Booking Owner)