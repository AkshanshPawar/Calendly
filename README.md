# Calendly Backend

Backend API for a scheduling application built with Express, TypeScript, and Prisma (frontend not included). Supports authentication, event types, availability rules, bookings, background jobs via Temporal, Redis caching, email notifications, and Google Calendar sync.

## Prerequisites

- **Node.js** and **npm**
- **PostgreSQL** (must be running separately; not included in `docker-compose`)
- **Docker Desktop** with Docker Compose (for Redis, Temporal, and MailHog)

## Setup

1. Install dependencies and copy the environment template:

   ```powershell
   npm install
   Copy-Item .env.example .env
   ```

2. Set the required variables in `.env`:

   ```dotenv
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DATABASE?schema=public
   JWT_SECRET=replace-with-a-long-random-secret
   ```

3. Start Redis, Temporal, and MailHog:

   ```powershell
   docker compose up -d
   ```

   - Temporal UI: http://localhost:8080
   - MailHog UI: http://localhost:8025

4. Run database migrations and generate the Prisma client:

   ```powershell
   npm run prisma:migrate
   npm run prisma:generate
   ```

5. Start the API server (listens on port `3001`):

   ```powershell
   npm run dev
   ```

   Verify it is up at http://localhost:3001/health.

6. *(Optional)* Start the Temporal worker in a second terminal:

   ```powershell
   npm run dev:worker
   ```

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_SECRET` | Yes | — | Secret used to sign auth tokens |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection string |
| `TEMPORAL_ADDRESS` | No | `localhost:7233` | Temporal server address |
| `TEMPORAL_NAMESPACE` | No | `default` | Temporal namespace |
| `TEMPORAL_TASK_QUEUE` | No | `calendly-tasks` | Temporal worker task queue |
| `SLOT_GENERATION_DAYS` | No | `30` | Days of availability slots to generate |
| `SMTP_HOST` | No | `localhost` | SMTP host (matches MailHog locally) |
| `SMTP_PORT` | No | `1025` | SMTP port (matches MailHog locally) |
| `SMTP_USER` | No | — | SMTP username, if required |
| `SMTP_PASS` | No | — | SMTP password, if required |
| `EMAIL_FROM` | No | — | Sender address for email notifications |
| `GOOGLE_CLIENT_ID` | No | — | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | — | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | No | — | Google OAuth callback URL |
| `GOOGLE_SENDER_EMAIL` | No | — | Sender email for Google Calendar integration |
| `GOOGLE_CALENDAR_ID` | No | `primary` | Target Google Calendar ID |

## API Overview

All routes are served under `http://localhost:3001`. Authenticated endpoints require the session/token returned by the sign-in flow.

| Prefix | Access | Description |
| --- | --- | --- |
| `GET /health` | Public | Health check |
| `/api/public` | Public | Host info, event types, available slots, and bookings |
| `/api/auth` | Public / Auth | Sign up, sign in, sign out, and current user |
| `/api/users` | Authenticated | User lookup and management |
| `/api/event-types` | Authenticated | Event type management |
| `/api/availability` | Authenticated | Availability rules and exceptions |
| `/api/bookings` | Authenticated | Booking management |
| `/api/integrations/google` | Callback | Google Calendar integration callback |

## Scripts

- `npm run dev` — Start the API server with auto-reload
- `npm run dev:worker` — Start the Temporal worker with auto-reload
- `npm run prisma:migrate` — Apply development migrations
- `npm run prisma:generate` — Generate the Prisma client
- `npm run prisma:format` — Format the Prisma schema
- `npm run prisma:studio` — Open Prisma Studio
- `npm run google:setup` — Run the Google integration setup helper

## Project Structure

```text
src/
  config/       Database, Redis, Temporal, email, and env configuration
  controllers/  HTTP request handlers
  dtos/         Request validation schemas
  middlewares/  Auth, validation, and error handling
  repositories/ Database access
  routers/      Route definitions
  services/     Application and integration logic
  temporal/     Temporal worker, activities, and workflows
prisma/         Schema and migrations
temporal/       Temporal local development config
```