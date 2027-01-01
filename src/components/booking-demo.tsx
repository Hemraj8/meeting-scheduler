'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from './icon';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAYS = [4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22];
const TIMES = ['1:00 PM', '2:00 PM', '3:00 PM'];

/**
 * A small guest's page that books a meeting by itself once it is on screen. It is drawn
 * in its finished state, and motion.css plays how it got there.
 */
export function BookingDemo() {
  const section = useRef<HTMLElement>(null);
  // Undefined until the browser has told us. Until then the demo stands still, finished.
  const [isSeen, setIsSeen] = useState<boolean>();
  const [round, setRound] = useState(1);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSeen(entry.isIntersecting);
        if (entry.isIntersecting) observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  let screenClass = 'demo-screen';
  if (isSeen !== undefined) screenClass += ' is-playing';
  if (isSeen === false) screenClass += ' is-waiting';

  return (
    <section ref={section} className="demo">
      <div className="demo-text">
        <h2>What your guest sees</h2>
        <p>Kenji picks a day, then a time. Every time is already on Tokyo’s clock.</p>
        <button type="button" className="button-quiet" onClick={() => setRound(round + 1)}>
          Play again
        </button>
      </div>
      {/* A new key makes React build the screen again, and new elements play from the start. */}
      <div key={round} className={screenClass} aria-hidden="true">
        <div className="demo-days">
          {WEEKDAYS.map((name) => (
            <span key={name} className="demo-label">
              {name}
            </span>
          ))}
          {DAYS.map((day) => (
            <span key={day} className={day === 14 ? 'demo-day is-chosen' : 'demo-day'}>
              {day}
            </span>
          ))}
        </div>
        <div className="demo-times">
          <span className="demo-label">14 January</span>
          {TIMES.map((time) => (
            <span key={time} className={time === '3:00 PM' ? 'demo-time is-chosen' : 'demo-time'}>
              {time}
            </span>
          ))}
        </div>
        <p className="demo-booked">
          <Icon name="check" />
          Booked for 3:00 PM
        </p>
        <span className="demo-pointer">
          <Icon name="cursor" />
        </span>
      </div>
    </section>
  );
}
