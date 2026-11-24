import AppShell from './components/AppShell';
import { AuthProvider } from './components/AuthProvider';
import AuthGate from './components/AuthGate';
import { ConfirmProvider } from './components/ConfirmProvider';
import { ToastProvider } from './components/ToastProvider';
import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'Dashboard',
    template: '%s · MindDock',
  },
  description: 'A calm workspace for tasks, diary entries, and project notes.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ToastProvider>
            <ConfirmProvider>
              <AuthGate>
                <AppShell>{children}</AppShell>
              </AuthGate>
            </ConfirmProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
