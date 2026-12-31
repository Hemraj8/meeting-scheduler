import type { Metadata } from 'next';
import Link from 'next/link';
import { LogInForm } from '@/components/log-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LogInPage() {
  return (
    <main className="page page-form">
      <h1>Sign in</h1>
      <LogInForm />
      <p className="muted">
        New here? <Link href="/signup">Create your link</Link>
      </p>
    </main>
  );
}
