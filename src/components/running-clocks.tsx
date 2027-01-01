'use client';

import { type ComponentProps, useEffect, useState } from 'react';
import { Clocks } from './clocks';

const DAY_MINUTES = 24 * 60;
const DURATION_MS = 4000;
// Small enough to look smooth, large enough not to draw the same picture twice.
const STEP_MINUTES = 5;

type Props = Omit<ComponentProps<typeof Clocks>, 'startsAt'> & { startsAt: string };

/**
 * The clocks run through one whole day and stop at the meeting.
 *
 * They start exactly one day early, so the first and the last picture show the same
 * times. That way nothing jumps when this code takes over from the server's HTML.
 */
export function RunningClocks({ startsAt, ...rest }: Props) {
  const [minutesEarly, setMinutesEarly] = useState(0);

  useEffect(() => {
    // motion.css can only switch off CSS animations, so this one has to ask for itself.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame: number;
    let beganAt: number | undefined;
    function draw(now: number) {
      beganAt ??= now;
      const progress = Math.min((now - beganAt) / DURATION_MS, 1);
      const minutes = DAY_MINUTES * (1 - easeInOut(progress));
      setMinutesEarly(Math.round(minutes / STEP_MINUTES) * STEP_MINUTES);
      if (progress < 1) frame = requestAnimationFrame(draw);
    }

    // The card needs a moment to arrive first.
    const wait = setTimeout(() => (frame = requestAnimationFrame(draw)), 900);
    return () => {
      clearTimeout(wait);
      cancelAnimationFrame(frame);
    };
  }, []);

  const moment = new Date(new Date(startsAt).getTime() - minutesEarly * 60_000);
  return <Clocks startsAt={moment} {...rest} />;
}

/** Slow at both ends: 0 stays 0 and 1 stays 1. */
const easeInOut = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;
