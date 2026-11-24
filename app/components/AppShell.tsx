'use client';

import Footer from './Footer';
import Navbar from './Navbar';
import { usePathname } from 'next/navigation';

const MINIMAL_LAYOUT_PATHS = ['/login', '/register'];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const minimalLayout = MINIMAL_LAYOUT_PATHS.includes(pathname);

  if (minimalLayout) {
    return <>{children}</>;
  }

  return (
    <div className="app-frame">
      <Navbar />
      <div className="app-main">
        <main className="app-content">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
