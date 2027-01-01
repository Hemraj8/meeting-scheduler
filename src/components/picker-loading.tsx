/** Grey shapes in the places of the calendar and the times, until the real ones are here. */
export function PickerLoading() {
  return (
    <div className="picker picker-loading" role="status" aria-label="Loading times">
      <div className="picker-bar" />
      <div className="calendar-grid">
        {Array.from({ length: 35 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="times">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    </div>
  );
}
