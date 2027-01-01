type Range = { startMinute: number; endMinute: number };

const MINUTES_PER_DAY = 24 * 60;

/** The dark ends of the bar: before 7 AM and from 9 PM. */
export const isNight = (minute: number) => minute < 7 * 60 || minute >= 21 * 60;

/**
 * A whole day as a bar, from midnight to midnight. Free time is yellow, a meeting is
 * black. The text next to it says the same, so screen readers skip the bar.
 */
export function DayStrip({ free = [], meeting }: { free?: Range[]; meeting?: Range }) {
  const place = ({ startMinute, endMinute }: Range) => ({
    left: `${(startMinute / MINUTES_PER_DAY) * 100}%`,
    width: `${(Math.max(endMinute - startMinute, 0) / MINUTES_PER_DAY) * 100}%`,
  });

  return (
    <div className="day-strip" aria-hidden="true">
      {free.map((range, i) => (
        <span key={i} style={place(range)} />
      ))}
      {meeting && <span className="is-meeting" style={place(meeting)} />}
    </div>
  );
}
