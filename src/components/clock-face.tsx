type Props = { hour: number };

/** A small round clock that shows a full hour. Decoration: the text next to it says the same. */
export function ClockFace({ hour }: Props) {
  return (
    <svg className="clock-face" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="24" />
      {/* Both hands are drawn at twelve and turned from there. In the same time the long
          one goes all the way round once for every hour. */}
      <line className="hand-long" x1="24" y1="24" x2="24" y2="9" style={turn(hour * 360)} />
      <line className="hand-short" x1="24" y1="24" x2="24" y2="14" style={turn(hour * 30)} />
    </svg>
  );
}

const turn = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });
