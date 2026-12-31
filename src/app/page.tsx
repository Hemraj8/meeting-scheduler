import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSignedInHost } from '@/lib/session';

export default async function HomePage() {
  if (await getSignedInHost()) redirect('/dashboard');

  return (
    <main className="page page-narrow home">
      <h1>Say when you’re free. Share one link.</h1>
      <p className="lead">
        People pick a time that suits them, on their own clock, wherever they are. No more “does
        Thursday work?”
      </p>
      <div className="button-row">
        <Link href="/signup" className="button">
          Create my link
        </Link>
        <Link href="/login" className="button-quiet">
          Sign in
        </Link>
      </div>
    </main>
  );
}
