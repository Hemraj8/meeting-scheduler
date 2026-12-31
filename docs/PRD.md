# Meeting scheduler: product requirements

## Goal

Two people should be able to agree on a meeting time without a chain of messages.
A host says once when they are free and shares one link. A guest picks a time and
is done.

## Who it is for

- **Host:** someone who takes meetings with people outside their company, often in
  other countries. They have an account.
- **Guest:** someone who received the link. They have no account and shouldn't need one.

## How it happens today

1. "When are you free?"
2. "Tuesday or Thursday afternoon?" (whose afternoon?)
3. "Thursday 3 pm works." (it has been taken since)
4. Back to step 1.

The two things that go wrong are **time zones** and **a time being taken in the
meantime**. The app has to get those two right before anything else matters.

## User stories and acceptance criteria

### 1. As a host, I set when I am free

- I choose my time zone, my meeting length and my hours for each weekday.
- A day can have several ranges, for example 9:00–12:00 and 14:00–17:00.
- Ranges that overlap or end before they start are refused with a clear message.
- "9:00" stays 9:00 on my clock after the clocks change.
- I can keep a gap between meetings, and block days off.

### 2. As a host, I share a link

- I have a working link as soon as I sign up, with sensible hours already filled in.
- I can copy it in one click.

### 3. As a guest, I book a time

- I see free times in my own time zone, and I can change that zone.
- I only see times that are in the future and not taken.
- I give my name and email. I don't create an account.
- If somebody takes the time first, I am told, and I can pick another one.

### 4. As a host or guest, I can see, move and cancel a booking

- The confirmation shows the time in both time zones.
- I can add the meeting to my calendar.
- I can move it to another free time, under the same rules as a new booking.
- Cancelling or moving frees the time for somebody else.

## Success metric

A guest who opens the link has a confirmed meeting in under a minute. No host ever
has two meetings that overlap.

## Risks

| Risk | What we do about it |
| --- | --- |
| Two guests book the same time at the same moment | The database refuses overlapping bookings, not only the app |
| Clock changes move meetings by an hour | Store hours in the host's local time, and bookings as exact moments |
| A guest sends a time the host never offered | The server works out the free times again before saving |
| No emails, so a guest loses the details | The confirmation page has its own link and a calendar file |

## Not in this version

Emails and reminders, syncing with Google or Outlook, several meeting types per host,
team meetings and payments.
