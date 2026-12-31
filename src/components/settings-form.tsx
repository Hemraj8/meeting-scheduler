'use client';

import { startTransition, useActionState, useState } from 'react';
import { saveSettings } from '@/actions/settings';
import type { HoursRange } from '@/lib/slots';
import { cityOf } from '@/lib/time-zones';
import { findHoursProblem, GAP_LENGTHS, MEETING_LENGTHS, sortHours } from '@/lib/weekly-hours';
import { HoursEditor } from './hours-editor';
import { SaveBar } from './save-bar';
import { TimeZoneSelect } from './time-zone-select';
import { WeekPanel } from './week-panel';

type Settings = {
  meetingTitle: string;
  meetingPlace: string;
  meetingMinutes: number;
  gapMinutes: number;
  timeZone: string;
  hours: HoursRange[];
};

type Props = { saved: Settings; timeZones: string[]; children: React.ReactNode };

/** The children are the days off. They have a form of their own, and forms can't be nested. */
export function SettingsForm({ saved, timeZones, children }: Props) {
  const [state, formAction, isPending] = useActionState(saveSettings, {});
  const [settings, setSettings] = useState(saved);

  const change = (part: Partial<Settings>) => setSettings({ ...settings, ...part });

  // React resets a form after its action has run, and that puts every select back to
  // its first option while our state still has the real value. The host would see the
  // wrong hours. Calling the action from here skips the reset.
  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => formAction(form));
  }

  return (
    <div className="availability">
      <aside>
        <WeekPanel hours={settings.hours} city={cityOf(settings.timeZone)} />
        <SaveBar
          formId="settings"
          state={state}
          problem={findHoursProblem(settings.hours)}
          isChanged={!isSame(settings, saved)}
          isPending={isPending}
          onDiscard={() => setSettings(saved)}
        />
      </aside>

      <div className="stack">
        <form id="settings" action={formAction} onSubmit={handleSubmit} className="stack">
          <section className="card stack">
            <div className="card-head">
              <h2>Weekly hours</h2>
              <div className="field-inline">
                <label htmlFor="timeZone">Time zone</label>
                <TimeZoneSelect
                  id="timeZone"
                  value={settings.timeZone}
                  onChange={(timeZone) => change({ timeZone })}
                  timeZones={timeZones}
                />
              </div>
            </div>
            <HoursEditor hours={settings.hours} onChange={(hours) => change({ hours })} />
            <input type="hidden" name="hours" value={JSON.stringify(settings.hours)} />
          </section>

          <section className="card stack">
            <h2>The meeting</h2>
            <div className="field-pair">
              <div className="field">
                <label htmlFor="meetingTitle">Title</label>
                <input
                  id="meetingTitle"
                  name="meetingTitle"
                  required
                  maxLength={100}
                  value={settings.meetingTitle}
                  onChange={(e) => change({ meetingTitle: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="meetingPlace">Where</label>
                <input
                  id="meetingPlace"
                  name="meetingPlace"
                  maxLength={300}
                  placeholder="A video link, phone number or address"
                  value={settings.meetingPlace}
                  onChange={(e) => change({ meetingPlace: e.target.value })}
                />
                <p className="hint">Guests see this after they book.</p>
              </div>
              <div className="field">
                <label htmlFor="meetingMinutes">Length</label>
                <select
                  id="meetingMinutes"
                  name="meetingMinutes"
                  value={settings.meetingMinutes}
                  onChange={(e) => change({ meetingMinutes: Number(e.target.value) })}
                >
                  {MEETING_LENGTHS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutes
                    </option>
                  ))}
                </select>
                <p className="hint">Meetings that are already booked keep their length.</p>
              </div>
              <div className="field">
                <label htmlFor="gapMinutes">Gap between meetings</label>
                <select
                  id="gapMinutes"
                  name="gapMinutes"
                  value={settings.gapMinutes}
                  onChange={(e) => change({ gapMinutes: Number(e.target.value) })}
                >
                  {GAP_LENGTHS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes === 0 ? 'No gap' : `${minutes} minutes`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
        </form>
        {children}
      </div>
    </div>
  );
}

/** Compares the way the server saves: hours in order, text without spaces around it. */
function isSame(a: Settings, b: Settings): boolean {
  const asSaved = (settings: Settings) =>
    JSON.stringify({
      ...settings,
      meetingTitle: settings.meetingTitle.trim(),
      meetingPlace: settings.meetingPlace.trim(),
      hours: sortHours(settings.hours),
    });
  return asSaved(a) === asSaved(b);
}
