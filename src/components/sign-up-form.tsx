'use client';

import { useActionState, useState } from 'react';
import { signUp } from '@/actions/auth';
import { FormMessage } from './form-message';
import { SubmitButton } from './submit-button';
import { useBrowserTimeZone } from './use-browser-time-zone';

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUp, {});
  const timeZone = useBrowserTimeZone();
  // Kept in state because React empties a form after its action has run, and nobody
  // wants to type their name again because the password was too short.
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  return (
    <form action={formAction} className="stack">
      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <p className="hint">Guests see this on your link.</p>
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <p className="hint">At least 8 characters.</p>
      </div>
      <input type="hidden" name="timeZone" value={timeZone ?? ''} />
      <FormMessage state={state} />
      <SubmitButton isPending={isPending}>Create my link</SubmitButton>
    </form>
  );
}
