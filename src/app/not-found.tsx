import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="page page-narrow stack">
      <h1>We can’t find that page</h1>
      <p>The link may be incomplete. Check it, or ask the person who sent it for a new one.</p>
      <p>
        <Link href="/">Go to the start page</Link>
      </p>
    </main>
  );
}
