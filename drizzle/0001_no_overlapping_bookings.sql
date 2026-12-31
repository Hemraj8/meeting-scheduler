-- Lets a GiST index compare host_id with "=" next to the time range below.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
-- No two active bookings of the same host may overlap. A unique starts_at isn't
-- enough: 10:00-10:30 and 10:15-10:45 start at different times and still clash.
-- tstzrange includes the start and leaves out the end, so 10:00-10:30 followed by
-- 10:30-11:00 is allowed.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "host_id" WITH =,
    tstzrange("starts_at", "ends_at") WITH &&
  ) WHERE ("cancelled_at" IS NULL);
