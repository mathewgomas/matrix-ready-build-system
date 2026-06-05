"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";

export default function Navbar() {
  const { data: session, status } = useSession();

  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-white shadow">
      
      <div className="font-bold text-lg">🚀 MyApp</div>

      <div className="flex items-center gap-4">
        <Link href="/dashboard">📊 Dashboard</Link>
        <Link href="/profile">👤 Profile</Link>

        {status === "loading" ? null : session ? (
          <>
            <span className="text-sm text-gray-600">
              👤 {session.user?.email}
            </span>

            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="px-3 py-1 bg-red-500 text-white rounded"
            >
              Logout
            </button>
          </>
        ) : (
          <Link href="/login">Login</Link>
        )}
      </div>
    </nav>
  );
}

