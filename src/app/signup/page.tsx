import type { Metadata } from 'next';
import Link from 'next/link';
import { Brand } from '@/components/brand';
import { SignUpForm } from '@/components/sign-up-form';

export const metadata: Metadata = { title: 'Create your link' };

export default function SignUpPage() {
  return (
    <div className="page">
      <header className="top-bar">
        <Brand />
      </header>
      <main className="sign-in">
        <div className="card">
          <h1>Create your link</h1>
          <SignUpForm />
          <p className="muted">
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
