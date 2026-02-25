# Eskalate News API

A RESTful API where **Authors** publish content and **Readers** consume it, with an **Analytics Engine** that records engagement and produces daily view reports.

## Tech Stack

- **Runtime:** Node.js 18+
- **Language:** TypeScript
- **Framework:** Express
- **Database:** PostgreSQL via **Supabase** (Prisma ORM)
- **Auth:** JWT, Argon2 for password hashing
- **Validation:** Zod
- **Scheduling:** node-cron (daily analytics job in GMT)

## Prerequisites

- Node.js 18 or later
- A **Supabase** project (database is hosted there)
- npm or yarn

## Setup

1. **Clone and enter the backend:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment variables (Supabase):**  
   Copy `.env.example` from the **repository root** (or `backend/.env.example`) to `backend/.env`, then:

   - **`DATABASE_URL`** – In [Supabase Dashboard](https://supabase.com/dashboard) go to **Project Settings → Database**.  
     **Recommended:** Use the **Connection pooling** URI (Session or Transaction mode, port 6543). Copy it and replace the `[YOUR-PASSWORD]` part with your database password.  
     If you use the **direct** URI (port 5432) and get *"Can't reach database server"* (P1001), switch to the pooler URL from the same page.
   - **`JWT_SECRET`** – Your own secret for signing API JWTs (min 32 characters; this is not Supabase’s JWT secret).
   - **`PORT`** – Server port (default `3000`).
   - **`NODE_ENV`** – e.g. `development` or `production`.

4. **Generate Prisma client and push schema to Supabase:**
   ```bash
   npm run db:generate
   npm run db:push
   ```
   This creates the tables (User, Article, ReadLog, DailyAnalytics) in your Supabase PostgreSQL database.

**Troubleshooting P1001 ("Can't reach database server"):** Use the **Connection pooling** connection string from Supabase (Dashboard → Project Settings → Database), not the direct one.

**If `db:push` hangs:** Create the tables manually. In Supabase go to **SQL Editor** → New query, paste the contents of `backend/prisma/supabase-init.sql`, and run it. Then run only `npm run db:generate` (no need to run `db:push`).

## Run

- **Development (with reload):**
  ```bash
  npm run dev
  ```

- **Production (build then start):**
  ```bash
  npm run build
  npm start
  ```

Server listens on `PORT` (default `http://localhost:3000`).

## Test

**Unit tests (mocked DB):** From the `backend` folder run `npm test`.

**Live API check:** With the server running (`npm run dev`), from `backend` run:
```bash
node scripts/test-api.mjs
```
This hits the real API and verifies signup, login, article CRUD, public feed, read tracking, dashboard, and soft delete. See **`backend/TESTING.md`** for a full manual testing guide (curl examples and assessment checklist).

**Postman:** Import **`backend/postman/Eskalate-News-API.postman_collection.json`** into Postman. It includes all endpoints; run **Login** first (author credentials) so the token is saved automatically, then use **Create Article** and other requests. Optional query params are included (enable/disable as needed).

## API Overview

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/signup` | No | Register (role: `author` or `reader`) |
| POST | `/auth/login` | No | Login; returns JWT |
| GET | `/articles` | No | Public feed (published, not deleted); query: `category`, `author`, `q`, `page`, `size` |
| GET | `/articles/:id` | Optional | Get article; creates ReadLog (non-blocking) |
| POST | `/articles` | Author | Create article |
| GET | `/articles/me` | Author | My articles (draft + published; optional `includeDeleted`) |
| PUT | `/articles/:id` | Author | Update own article |
| DELETE | `/articles/:id` | Author | Soft-delete own article |
| GET | `/author/dashboard` | Author | Paginated list of my articles with TotalViews |

All JSON responses follow the base shape: `{ Success, Message, Object, Errors }`.  
List endpoints add `PageNumber`, `PageSize`, `TotalSize`.

## Environment Variables (summary)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Supabase PostgreSQL connection string (from Dashboard → Settings → Database) |
| `JWT_SECRET` | Your API JWT signing secret (not Supabase’s JWT secret) |
| `PORT` | HTTP port (default `3000`) |
| `NODE_ENV` | `development` or `production` |

## Preventing duplicate ReadLogs (same user, same article, rapid refresh)

To avoid many ReadLog entries when a user refreshes the article page repeatedly:

1. **Time-window deduplication:** Before creating a ReadLog, check if one already exists for the same `(articleId, readerId)` (or `(articleId, IP)` for guests) within the last N seconds (e.g. 10–60). If so, skip creating a new row. This can be done in the same non-blocking job that creates the ReadLog.
2. **Unique constraint + upsert:** Add a unique constraint on `(articleId, readerId, date)` (with date in GMT day) and use an upsert that only increments a counter or updates a “last read at” timestamp. Then the analytics job would aggregate from this table instead of raw “one row per read” logs.
3. **Rate limiting:** Apply rate limiting per user or per IP for `GET /articles/:id` (e.g. 1 request per 10 seconds per article). This reduces load and naturally limits ReadLog creation.

The current implementation creates one ReadLog per request; adding (1) or (2) in the `recordReadLog` path would address the bonus question.

## Repository Layout

- All source and logic live under **`/backend`** (as required).
- `README.md` and root-level `.env.example` are in the repository root for easy access.
