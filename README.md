# Meeting scheduler

[![Checks](https://github.com/Hemraj8/meeting-scheduler/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Hemraj8/meeting-scheduler/actions/workflows/checks.yml)

A small scheduling app, like Calendly. Hosts set their weekly hours and share a link.
Guests open the link, see the free times in their own time zone and book one. Guests
don't need an account.

**Try it: [book a time with Maya](https://meeting-scheduler-sand.vercel.app/book/maya)**, or
[sign in as the host](https://meeting-scheduler-sand.vercel.app/login) with the demo account below.

![Booking page, week view](docs/booking-page.jpg)

Plan and scope: [docs/PRD.md](docs/PRD.md)

## Run it

You need Node.js 20.19 or newer (22.12 or newer if you are on 22), and Docker for the database.

```bash
cp .env.example .env
docker compose up -d --wait   # starts Postgres on port 5433
npm install
npm run db:migrate            # creates the tables
npm run db:seed               # adds a demo host with two meetings
npm run dev
```

Open <http://localhost:3000>. Demo account, also on the live site:

| | |
| --- | --- |
| Email | `maya@example.com` |
| Password | `demo-maya-2027` |
| Guest link | <http://localhost:3000/book/maya> |

Without Docker, set `DATABASE_URL` in `.env` to any empty Postgres database (14 or newer).

```bash
npm test             # uses the database from .env, and cleans up after itself
npm run lint
npm run typecheck
```

The same checks and a build run on every pull request.

## How it works

```text
src/app/          pages, and one route that returns the calendar file
src/actions/      what the forms call on the server: check the input, then save
src/components/   the interactive parts of the pages
src/lib/          the logic: free times, bookings, sign-in, date formatting
src/styles/       plain CSS: the shared base, then one file per area
src/db/           tables, connection and demo data
drizzle/          the SQL that builds the database, in order
tests/            free times, bookings, forms, sign-in, dates and the calendar file
```

1. A guest opens a link. The server loads the host's hours, days off and bookings, and
   [`src/lib/slots.ts`](src/lib/slots.ts) turns them into a list of free start times.
2. The browser groups those by day in the guest's time zone.
3. On submit, the server builds the list again, checks that the time is still on it and
   saves the booking.

## Main decisions

- **Hours are stored in local time, bookings in UTC.** 9:00 should stay 9:00 for the host
  after a clock change, so hours are minutes since midnight plus a zone name like
  `America/New_York`. A booking is a fixed moment, so that one is UTC.
- **Double bookings are blocked in the database.** Checking first and saving after isn't
  safe when two guests book at the same time. A Postgres exclusion constraint rejects
  overlapping bookings, including partial overlaps.
- **Saving a booking locks the host's row.** Bookings for one host run one at a time.
  Without the lock, guests racing for the same slot can deadlock. It also covers the gap
  between meetings, which the constraint doesn't check.
- **Guests manage a booking by its URL.** It has a random id, and anyone with the URL can
  move or cancel the meeting. Fine for this, not for sensitive data.
- **Server actions instead of API routes.** The forms are the only client, so there is no
  separate API to maintain.
- **Few dependencies.** Next.js, Drizzle, `pg` and Luxon, plus one Vercel package for
  database connections. Passwords are hashed with Node's scrypt. Styling is plain CSS.

### Where the brief was open

- Guests can book up to 60 days ahead, with at least one hour of notice.
- The gap between meetings applies before and after each one. Default is no gap.
- New hosts start with Monday to Friday, 9:00 to 17:00.
- Changing hours, days off or meeting length doesn't affect existing bookings. A moved
  booking keeps its length.
- Title and place are always the current ones, so a new video link also shows up on
  older bookings.
- The week view starts today, not on Monday. Phones only have the month view.

## What doesn't work yet

- No emails. Guests have to save the confirmation page or the calendar file, and hosts
  see changes only on their dashboard.
- No Google or Outlook sync.
- One meeting type per host.
- No rate limiting on sign-in or bookings, and no password reset.
- Hours can't cross midnight. 22:00 to 2:00 has to be added as two ranges, and no slot
  spans midnight.
- On the day the clocks go back, the repeated hour shows the same time twice.

## Deploy

Runs on Vercel and Neon.

1. Import the repo in Vercel.
2. Under Storage, create a Neon database in Singapore and connect it. This sets
   `DATABASE_URL`. `vercel.json` runs the app in the same region.
3. Run `npm run db:migrate` and `npm run db:seed` locally with that `DATABASE_URL`.
4. Redeploy. Also needed after changing the database password.

## AI use

I used Claude Code (Anthropic's Claude Opus) for most of this project: planning,
designing the interface, writing the code, tests and documents, and trying the app in a
browser. I chose the direction and approved the plan before it was built.

No template, tutorial or other repository was used. The week view is an idea from Cal.com
and SavvyCal, and the clocks in the headline from Cal.com. No code was copied. Font:
Manrope. Icons: Phosphor (MIT).
