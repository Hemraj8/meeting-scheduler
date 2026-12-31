'use client';

import { startTransition, useActionState, useState } from 'react';
import { saveSettings } from '@/actions/settings';
import type { HoursRange } from '@/lib/slots';
import { GAP_LENGTHS, MEETING_LENGTHS } from '@/lib/weekly-hours';
import { FormMessage } from './form-message';
import { HoursEditor } from './hours-editor';
import { SubmitButton } from './submit-button';
import { TimeZoneSelect } from './time-zone-select';

type Settings = {
  meetingTitle: string;
  meetingPlace: string;
  meetingMinutes: number;
  gapMinutes: number;
  timeZone: string;
  hours: HoursRange[];
};

export function SettingsForm({ saved, timeZones }: { saved: Settings; timeZones: string[] }) {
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
    <form action={formAction} onSubmit={handleSubmit} className="stack-large">
      <section className="setting">
        <div className="setting-about">
          <h2>The meeting</h2>
          <p className="muted">What guests see when they open your link.</p>
        </div>
        <div className="card stack">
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
          <div className="field-pair">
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
        </div>
      </section>

      <section className="setting">
        <div className="setting-about">
          <h2>Weekly hours</h2>
          <p className="muted">When guests can book you, in a normal week.</p>
        </div>
        <div className="card stack">
          <div className="field">
            <label htmlFor="timeZone">Your time zone</label>
            <TimeZoneSelect
              id="timeZone"
              value={settings.timeZone}
              onChange={(timeZone) => change({ timeZone })}
              timeZones={timeZones}
            />
            <p className="hint">The hours below are on this clock. Guests see them on theirs.</p>
          </div>
          <HoursEditor hours={settings.hours} onChange={(hours) => change({ hours })} />
          <input type="hidden" name="hours" value={JSON.stringify(settings.hours)} />
        </div>
      </section>

      <div className="save-bar">
        <SubmitButton isPending={isPending}>Save changes</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
