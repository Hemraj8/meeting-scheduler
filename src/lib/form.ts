/** What a form action sends back when it didn't redirect. */
export type FormState = { error?: string; success?: string };

/** Reads a text field. Missing fields and uploaded files become an empty string. */
export function readText(form: FormData, name: string): string {
  const value = form.get(name);
  // Nobody can type a null character, but Postgres refuses to store one.
  return typeof value === 'string' ? value.replaceAll('\0', '').trim() : '';
}

// Only catches typing mistakes. The one real check of an address is sending an email to it.
export const looksLikeEmail = (value: string) =>
  value.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
