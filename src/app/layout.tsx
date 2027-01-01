import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import '@/styles/base.css';
import '@/styles/guest.css';
import '@/styles/home.css';
import '@/styles/host.css';
import '@/styles/motion.css';

// Next downloads the font while building and serves it from our own server, so
// visitors' browsers never contact Google.
const manrope = Manrope({ subsets: ['latin', 'latin-ext'] });

export const metadata: Metadata = {
  title: { default: 'Meeting scheduler', template: '%s · Meeting scheduler' },
  description: 'Share one link and let people book a time that works for both of you.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.className}>
      <body>{children}</body>
    </html>
  );
}
