import { describe, expect, it } from 'vitest';
import { countHours, findHoursProblem, formatMinute, parseHours, sortHours } from '@/lib/weekly-hours';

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

it('counts the hours of a week, and a backwards range as nothing', () => {
  const morning = { weekday: 1, startMinute: 540, endMinute: 720 };
  const short = { weekday: 2, startMinute: 600, endMinute: 645 };
  const backwards = { weekday: 3, startMinute: 700, endMinute: 600 };
  expect(countHours([morning, short, backwards])).toBe(3.75);
  expect(countHours([])).toBe(0);
});

it('sorts hours by day, then by time, and leaves the original alone', () => {
  const late = { weekday: 1, startMinute: 840, endMinute: 900 };
  const early = { weekday: 1, startMinute: 540, endMinute: 600 };
  const tuesday = { weekday: 2, startMinute: 0, endMinute: 60 };
  const hours = [tuesday, late, early];
  expect(sortHours(hours)).toEqual([early, late, tuesday]);
  expect(hours[0]).toBe(tuesday);
});
