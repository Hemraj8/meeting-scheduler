import type { Metadata } from 'next';
import Link from 'next/link';
import { SignUpForm } from '@/components/sign-up-form';

export const metadata: Metadata = { title: 'Create your link' };

export default function SignUpPage() {
  return (
    <main className="page page-form">
      <h1>Create your link</h1>
      <SignUpForm />
      <p className="muted">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </main>
  );
}
