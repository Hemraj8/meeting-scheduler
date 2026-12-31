import type { FormState } from '@/lib/form';

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <p role="alert" className="message message-error">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p role="status" className="message message-success">
        {state.success}
      </p>
    );
  }
  return null;
}
