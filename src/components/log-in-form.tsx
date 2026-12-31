'use client';

import { useActionState, useState } from 'react';
import { logIn } from '@/actions/auth';
import { FormMessage } from './form-message';
import { SubmitButton } from './submit-button';

export function LogInForm() {
  const [state, formAction, isPending] = useActionState(logIn, {});
  const [email, setEmail] = useState('');

  return (
    <form action={formAction} className="stack">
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
          autoComplete="current-password"
          required
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton isPending={isPending}>Sign in</SubmitButton>
    </form>
  );
}
