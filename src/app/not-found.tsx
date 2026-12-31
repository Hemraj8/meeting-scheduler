import Link from 'next/link';
import { Brand } from '@/components/brand';

export default function NotFound() {
  return (
    <div className="page">
      <header className="top-bar">
        <Brand />
      </header>
      <main className="sign-in">
        <div className="card">
          <h1>We can’t find that page</h1>
          <p>The link may be incomplete. Check it, or ask the person who sent it for a new one.</p>
          <Link href="/" className="button">
            Go to the start page
          </Link>
        </div>
      </main>
    </div>
  );
}
