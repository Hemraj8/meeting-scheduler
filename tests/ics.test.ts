import { expect, it } from 'vitest';
import { buildIcs } from '@/lib/ics';

const event = {
  id: 'abc',
  title: 'Intro call',
  place: 'https://meet.example.com/abc',
  description: '',
  startsAt: new Date('2027-01-04T09:00:00Z'),
  endsAt: new Date('2027-01-04T09:30:00Z'),
  updatedAt: new Date('2027-01-01T00:00:00Z'),
};

it('writes the times in UTC', () => {
  const file = buildIcs(event);
  expect(file).toContain('DTSTART:20270104T090000Z\r\n');
  expect(file).toContain('DTEND:20270104T093000Z\r\n');
});

it("doesn't let a guest's note add its own lines to the file", () => {
  const file = buildIcs({ ...event, description: 'Hi, all\nDTSTART:20300101T000000Z' });
  expect(file).toContain('DESCRIPTION:Hi\\, all\\nDTSTART');
  expect(file.match(/^DTSTART/gm)).toHaveLength(1);
});

it('folds long lines without losing text', () => {
  const place = 'Café '.repeat(40).trim();
  const file = buildIcs({ ...event, place });
  expect(file.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  expect(file.replaceAll('\r\n ', '')).toContain(`LOCATION:${place}`);
});
