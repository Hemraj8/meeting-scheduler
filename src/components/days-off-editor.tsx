'use client';

import { useActionState } from 'react';
import { addDaysOff, removeDaysOff } from '@/actions/days-off';
import { formatDate } from '@/lib/format';
import { FormMessage } from './form-message';
import { Icon } from './icon';
import { SubmitButton } from './submit-button';

type Props = {
  daysOff: { id: string; firstDay: string; lastDay: string }[];
  /** Today on the host's calendar, like "2027-01-04". */
  today: string;
};

export function DaysOffEditor({ daysOff, today }: Props) {
  const [state, formAction, isPending] = useActionState(addDaysOff, {});

  return (
    <section className="setting">
      <div className="setting-about">
        <h2>Days off</h2>
        <p className="muted">Holidays and other days you can’t meet. These are saved right away.</p>
      </div>
      <div className="card stack">
        {daysOff.length === 0 ? (
          <p className="muted">No days off planned.</p>
        ) : (
          <ul className="days-off">
            {daysOff.map(({ id, firstDay, lastDay }) => {
              const label =
                firstDay === lastDay
                  ? formatDate(firstDay)
                  : `${formatDate(firstDay)} to ${formatDate(lastDay)}`;
              return (
                <li key={id}>
                  <span>{label}</span>
                  <form action={removeDaysOff.bind(null, id)}>
                    <button type="submit" className="icon-button" aria-label={`Remove ${label}`}>
                      <Icon name="trash" />
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
        <form action={formAction} className="stack">
          <div className="field-pair">
            <div className="field">
              <label htmlFor="firstDay">First day</label>
              <input id="firstDay" name="firstDay" type="date" min={today} required />
            </div>
            <div className="field">
              <label htmlFor="lastDay">Last day (optional)</label>
              <input id="lastDay" name="lastDay" type="date" min={today} />
            </div>
          </div>
          <SubmitButton isPending={isPending}>Block these days</SubmitButton>
        </form>
        <FormMessage state={state} />
      </div>
    </section>
  );
}
