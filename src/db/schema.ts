import { sql } from 'drizzle-orm';
import { check, date, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const hosts = pgTable('hosts', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  // The last part of the host's link: /book/<slug>
  slug: text().notNull().unique(),
  // An IANA name such as "America/New_York", not an offset such as "-05:00".
  // The offset changes with daylight saving, the name doesn't.
  timeZone: text('time_zone').notNull(),
  meetingTitle: text('meeting_title').notNull(),
  meetingMinutes: integer('meeting_minutes').notNull().default(30),
  // Free time to keep before and after every meeting.
  gapMinutes: integer('gap_minutes').notNull().default(0),
  // A video link, a phone number or an address, in the host's own words.
  meetingPlace: text('meeting_place').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable('sessions', {
  // A hash of the token in the cookie, so a leaked table can't be used to sign in.
  tokenHash: text('token_hash').primaryKey(),
  hostId: uuid('host_id')
    .notNull()
    .references(() => hosts.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

// One row is one range on one weekday. Two rows for a Monday means a break in between.
export const weeklyHours = pgTable(
  'weekly_hours',
  {
    id: uuid().primaryKey().defaultRandom(),
    hostId: uuid('host_id')
      .notNull()
      .references(() => hosts.id, { onDelete: 'cascade' }),
    // 1 is Monday and 7 is Sunday, the same as Luxon.
    weekday: integer().notNull(),
    // Minutes on the host's clock: 540 is 9:00. Not UTC, because "9:00" has to
    // stay 9:00 after the clocks change. 1440 means midnight at the end of the day.
    startMinute: integer('start_minute').notNull(),
    endMinute: integer('end_minute').notNull(),
  },
  (table) => [
    index().on(table.hostId),
    check('weekly_hours_weekday', sql`${table.weekday} between 1 and 7`),
    check(
      'weekly_hours_range',
      sql`${table.startMinute} >= 0 and ${table.startMinute} < ${table.endMinute} and ${table.endMinute} <= 1440`,
    ),
  ],
);

// Dates on the host's calendar, both included. Not moments: a day off is "24 December",
// whatever the time zone does.
export const daysOff = pgTable(
  'days_off',
  {
    id: uuid().primaryKey().defaultRandom(),
    hostId: uuid('host_id')
      .notNull()
      .references(() => hosts.id, { onDelete: 'cascade' }),
    firstDay: date('first_day', { mode: 'string' }).notNull(),
    lastDay: date('last_day', { mode: 'string' }).notNull(),
  },
  (table) => [
    index().on(table.hostId),
    check('days_off_range', sql`${table.firstDay} <= ${table.lastDay}`),
  ],
);

// The rule that stops overlapping bookings is in drizzle/0001_no_overlapping_bookings.sql.
// Drizzle can't describe that kind of constraint here.
export const bookings = pgTable(
  'bookings',
  {
    // Random, and only shown to the host and the guest. Knowing it is what lets a
    // guest open or cancel the booking without an account.
    id: uuid().primaryKey().defaultRandom(),
    hostId: uuid('host_id')
      .notNull()
      .references(() => hosts.id, { onDelete: 'cascade' }),
    guestName: text('guest_name').notNull(),
    guestEmail: text('guest_email').notNull(),
    guestTimeZone: text('guest_time_zone').notNull(),
    note: text().notNull().default(''),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    // Stored, not worked out from the host's meeting length, so that changing the
    // length later doesn't change meetings that are already booked.
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index().on(table.hostId, table.startsAt),
    check('bookings_range', sql`${table.startsAt} < ${table.endsAt}`),
  ],
);

export type Host = typeof hosts.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
