import { HostHeader } from '@/components/host-header';

/**
 * The frame around the pages behind the sign-in. Next keeps it on screen when a host
 * goes from one page to the other. The folder's name is in brackets, so it isn't part
 * of the address.
 *
 * Nothing here may wait for the database: a click on a tab would then wait for it too.
 * That is why each page checks for itself who is signed in.
 */
export default function HostLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page">
      <HostHeader />
      {children}
    </div>
  );
}
