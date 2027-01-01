# Meeting scheduler

[![Checks](https://github.com/Hemraj8/meeting-scheduler/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Hemraj8/meeting-scheduler/actions/workflows/checks.yml)

A host says when they are free and shares one link. A guest opens it, sees the free
times on their own clock, and books one. No account needed for guests.

**Try it: [book a time with Maya](https://meeting-scheduler-sand.vercel.app/book/maya)**, or
[sign in as the host](https://meeting-scheduler-sand.vercel.app/login) with the demo account below.

![Picking a time: seven days next to each other, with every free time in yellow](docs/booking-page.jpg)

The one-page plan behind it is in [docs/PRD.md](docs/PRD.md).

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

Open <http://localhost:3000>. The demo account is made up, and works on the live site too:

| | |
| --- | --- |
| Email | `maya@example.com` |
| Password | `demo-maya-2027` |
| Guest link | <http://localhost:3000/book/maya> |

No Docker? Put the address of any empty Postgres database (14 or newer) in `.env`.

```bash
npm test             # uses the database from .env, and cleans up after itself
npm run lint
npm run typecheck
```

GitHub runs the same checks and a build on every pull request.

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

When a guest opens a link, the server loads the host's weekly hours, days off and
bookings, and [`src/lib/slots.ts`](src/lib/slots.ts) turns them into a list of free
moments. The browser groups those by day in the guest's time zone, and shows them as a
month or as a week. When the guest books, the server works the list out again, checks
that the chosen time is on it, and saves the booking.

## Main decisions

**Weekly hours are local time, bookings are exact moments.** A host who is free at
9:00 means 9:00 on their clock, all year. In New York that is 14:00 UTC in winter and
13:00 in summer, so storing it as UTC would be wrong for half the year. Hours are
stored as minutes on the host's clock plus a zone name such as `America/New_York`. A
booking is one moment that never moves, so it is stored in UTC.

**The database refuses overlapping bookings.** Checking "is it free?" and then saving
leaves a gap in which a second guest can do the same. A Postgres exclusion constraint
closes it. It compares time ranges, because 10:00–10:30 and 10:15–10:45 clash even
though they start at different times.

**Bookings of one host are saved one after another.** Saving locks the host's row, then
checks the time, then writes. The constraint alone isn't enough for two reasons. Guests
who raced for a slot made Postgres wait a second on each deadlock, and a test with 20
guests ran into its 5-second limit. And two neighbouring meetings can break the host's
gap without overlapping.

**The booking's address is the guest's key.** Guests have no account, so whoever has
the random address of a booking can see, move and cancel it. That suits a meeting. It
wouldn't suit anything more sensitive.

**No API routes for the forms.** They use Next.js server actions, so there is one place
per form that checks the input and saves it.

**Few dependencies.** Next.js, Drizzle (queries), `pg` (the Postgres driver) and Luxon
(time zones). Password hashing uses Node's built-in scrypt.

**One idea for the design.** Yellow means free and black means booked, on every screen.
The bar that shows a whole day from midnight to midnight appears wherever time matters,
so a host in Lisbon can see that their morning is Tokyo's evening. It is plain CSS without a
component library. The font is Manrope, which Next.js downloads while building, and the
icons are from Phosphor (MIT).

### Choices the brief left open

- Guests can switch to a week, to compare days without clicking through them. It starts
  today and not on Monday, so it is never mostly over. Phones only get the month, because
  seven columns don't fit.
- Guests can book up to 60 days ahead, with at least one hour of notice.
- A gap between meetings counts before and after each one. It starts at none.
- A new host starts with Monday to Friday, 9:00 to 17:00, so the link works at once.
- Changing the hours, days off or the meeting length doesn't touch meetings that are
  booked. A booking that is moved keeps its own length.
- The host's title and place are shown as they are now, so a new video link reaches
  guests who booked earlier.

## What doesn't work yet

- **No emails.** Guests have to save the confirmation page or the calendar file, and
  hosts only learn about bookings and cancellations on their page.
- **No Google or Outlook sync.** The app doesn't know about meetings made elsewhere.
- **One kind of meeting per host.**
- **No limit on sign-in attempts or bookings**, and no "forgot my password". Both are
  needed before real use.
- **Ranges can't cross midnight.** 22:00 to 2:00 has to be entered as two ranges, and no
  meeting is offered across midnight itself.
- **On the day clocks go back**, the repeated hour shows the same time twice in the list.

## Put it online

The app runs anywhere that runs Next.js, with any Postgres. For Vercel and Neon:

1. Import the repository in Vercel.
2. In the project's Storage tab, create a Neon database in Singapore and connect it. This
   sets `DATABASE_URL`. `vercel.json` runs the app in Singapore too, because every page asks
   the database a few questions and each one would otherwise cross an ocean.
3. From your machine, with the database's address as `DATABASE_URL`, run
   `npm run db:migrate` and `npm run db:seed`.
4. Deploy again. The same goes for a changed database password: a deployment keeps the
   settings it started with.

## AI use

I used Claude Code (Anthropic's Claude Opus) for most of this project: planning,
designing the interface, writing the code, tests and documents, and trying the app in a
browser. I chose the direction and approved the plan before it was built.

I didn't start from a template, tutorial or other repository. I did look at other
scheduling apps: the week view is an idea from Cal.com and SavvyCal, and the small clocks
in the headline are inspired by Cal.com's. The code and the design are this project's own.
