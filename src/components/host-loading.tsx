/**
 * What a host sees right after clicking a tab, until the server has the real page.
 * Next loads it in advance, so a click gets an answer even when the database is slow.
 */
export function HostLoading({ title }: { title: string }) {
  return (
    <main className="stack-large">
      <h1>{title}</h1>
      <p className="muted loading" role="status">
        Loading…
      </p>
    </main>
  );
}
