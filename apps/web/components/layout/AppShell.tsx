import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <Sidebar />

      <div className="flex-1">
        <TopNav />

        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
