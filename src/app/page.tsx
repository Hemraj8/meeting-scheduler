import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookingDemo } from '@/components/booking-demo';
import { Brand } from '@/components/brand';
import { DayStrip } from '@/components/day-strip';
import { RunningClocks } from '@/components/running-clocks';
import { getSignedInHost } from '@/lib/session';

const MORNING = { startMinute: 9 * 60, endMinute: 12 * 60 };
const AFTERNOON = { startMinute: 13 * 60, endMinute: 17 * 60 };
const MEETING = { startMinute: 14 * 60, endMinute: 15 * 60 };

export default async function HomePage() {
  if (await getSignedInHost()) redirect('/dashboard');

  return (
    <div className="page">
      <header className="top-bar">
        <Brand />
        <Link href="/login" className="button-quiet">
          Sign in
        </Link>
      </header>
      <main>
        <section className="hero">
          <div className="hero-text">
            {/* True all year: neither country changes its clocks. */}
            <h1>Nine in Nairobi is three in Tokyo.</h1>
            <p className="lead">
              Say when you’re free and share one link. Guests pick a time on their own clock, so
              nobody has to do the maths.
            </p>
            <Link href="/signup" className="button">
              Create my link
            </Link>
          </div>
          <figure className="example">
            <figcaption>One call, two clocks</figcaption>
            <RunningClocks
              startsAt="2027-01-14T06:00:00Z"
              meetingMinutes={60}
              people={[
                { name: 'Amina', timeZone: 'Africa/Nairobi' },
                { name: 'Kenji', timeZone: 'Asia/Tokyo' },
              ]}
            />
            <p className="day-scale" aria-hidden="true">
              <span>Midnight</span>
              <span>Noon</span>
              <span>Midnight</span>
            </p>
          </figure>
        </section>

        <BookingDemo />

        <ol className="steps">
          <li>
            <DayStrip free={[MORNING, AFTERNOON]} />
            <h2>Set your week</h2>
            <p className="muted">Choose your hours, a gap between meetings and your days off.</p>
          </li>
          <li>
            <DayStrip free={[AFTERNOON]} />
            <h2>Send your link</h2>
            <p className="muted">Guests see only the times that are still free. No account needed.</p>
          </li>
          <li>
            <DayStrip free={[AFTERNOON]} meeting={MEETING} />
            <h2>Get booked</h2>
            <p className="muted">The time is taken off your page. Either of you can move or cancel it.</p>
          </li>
        </ol>
      </main>
    </div>
  );
}
