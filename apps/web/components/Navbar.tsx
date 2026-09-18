'use client';

import Link from 'next/link';

export default function Navbar() {
  return (
    <nav className="bg-white border-b px-6 py-4">
      <div className="flex gap-4">
        <Link href="/dashboard">Dashboard</Link>
        <Link href="/profile">Profile</Link>
        <Link href="/settings">Settings</Link>
        <Link href="/billing">Billing</Link>
        <Link href="/admin">Admin</Link>
      </div>
    </nav>
  );
}
