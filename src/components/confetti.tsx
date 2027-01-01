const PIECES = 24;

/** Small bars that burst out from behind the check mark. motion.css makes them move. */
export function Confetti() {
  return (
    <span className="confetti" aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => {
        // Spread evenly in a circle. The distance differs, so it doesn't look like a ring.
        const angle = (i / PIECES) * 2 * Math.PI;
        const distance = 72 + ((i * 37) % 56);
        const style = {
          '--x': `${Math.round(Math.cos(angle) * distance)}px`,
          '--y': `${Math.round(Math.sin(angle) * distance)}px`,
          '--turn': `${i * 50}deg`,
        } as React.CSSProperties;
        return <i key={i} style={style} />;
      })}
    </span>
  );
}
