import { zoneLabel } from '@/lib/time-zones';

type Props = {
  id: string;
  value: string;
  onChange: (timeZone: string) => void;
  /** Comes from the server, because the server and the browser can know different zones. */
  timeZones: string[];
};

export function TimeZoneSelect({ id, value, onChange, timeZones }: Props) {
  const options = timeZones.includes(value) ? timeZones : [value, ...timeZones];
  return (
    <select id={id} name="timeZone" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((zone) => (
        <option key={zone} value={zone}>
          {zoneLabel(zone)}
        </option>
      ))}
    </select>
  );
}
