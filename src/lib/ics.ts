type CalendarEvent = {
  id: string;
  title: string;
  place: string;
  description: string;
  startsAt: Date;
  endsAt: Date;
  /** When this version of the file was made. Newer files replace older ones. */
  updatedAt: Date;
};

/** Builds an .ics file, the format Google, Apple and Outlook calendars can all open. */
export function buildIcs(event: CalendarEvent): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Meeting scheduler//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@meeting-scheduler`,
    `DTSTAMP:${utcStamp(event.updatedAt)}`,
    // In UTC, so each calendar shows it in its owner's own zone.
    `DTSTART:${utcStamp(event.startsAt)}`,
    `DTEND:${utcStamp(event.endsAt)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(event.place)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  // The format requires Windows line endings.
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** "2027-01-04T09:00:00.000Z" becomes "20270104T090000Z". */
const utcStamp = (moment: Date) => moment.toISOString().replace(/[-:]|\.\d{3}/g, '');

/** Commas, semicolons and line breaks have a meaning in the format, so they need a backslash. */
const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, (character) => `\\${character}`).replace(/\r\n|\r|\n/g, '\\n');

/**
 * Lines may be 75 bytes long at most. Longer ones continue on the next line after a
 * space. Counting 60 bytes leaves room, and going by whole characters keeps "é" in one piece.
 */
function foldLine(line: string): string {
  let folded = '';
  let bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 60) {
      folded += '\r\n ';
      bytes = 0;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}
