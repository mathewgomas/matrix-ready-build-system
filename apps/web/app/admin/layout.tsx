import { ReactNode } from 'react';
import Sidebar from '@/components/admin/Sidebar';
import Header from '@/components/admin/Header';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        <header className="border-b bg-white p-4">
          <Header />
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
