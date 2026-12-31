import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/brand';
import { LogInForm } from '@/components/log-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LogInPage() {
  return (
    <div className="page">
      <header className="top-bar">
        <Brand />
      </header>
      <main className="sign-in">
        <div className="card">
          <h1>Sign in</h1>
          <LogInForm />
          <p className="muted">
            New here? <Link href="/signup">Create your link</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
