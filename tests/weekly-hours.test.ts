import { describe, expect, it } from 'vitest';
import { findHoursProblem, formatMinute, parseHours } from '@/lib/weekly-hours';

const monday = (startMinute: number, endMinute: number) => ({ weekday: 1, startMinute, endMinute });

describe('findHoursProblem', () => {
  it('accepts ranges that touch, in any order', () => {
    expect(findHoursProblem([monday(720, 1020), monday(540, 720)])).toBeUndefined();
  });

  it('refuses overlapping ranges on one day', () => {
    expect(findHoursProblem([monday(540, 720), monday(700, 1020)])).toBe(
      'Monday: two ranges overlap.',
    );
  });

  it('refuses a range that ends before it starts', () => {
    expect(findHoursProblem([monday(1020, 540)])).toContain('has to be after');
  });
});

describe('parseHours', () => {
  it('reads valid hours', () => {
    expect(parseHours('[{"weekday":1,"startMinute":540,"endMinute":600}]')).toEqual([
      monday(540, 600),
    ]);
  });

  it.each(['not json', '{}', '[null]', '[{"weekday":8,"startMinute":0,"endMinute":60}]'])(
    'refuses %s',
    (json) => expect(parseHours(json)).toBeUndefined(),
  );
});

it('formats minutes as a clock time', () => {
  expect([0, 540, 720, 1050, 1440].map(formatMinute)).toEqual([
    '12:00 AM',
    '9:00 AM',
    '12:00 PM',
    '5:30 PM',
    'Midnight',
  ]);
});
