import Link from 'next/link';

/** The mark is a day bar: a night, a free morning and a booked hour. */
export function Brand() {
  return (
    <Link href="/" className="brand">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#17181c" />
        <rect x="6" y="9" width="20" height="6" rx="2" fill="#ffd43b" />
        <rect x="6" y="18" width="12" height="6" rx="2" fill="#fff" />
      </svg>
      Meeting scheduler
    </Link>
  );
}
