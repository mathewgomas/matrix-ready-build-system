"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import LogoutButton from "./LogoutButton";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot() {
  return !!localStorage.getItem("token");
}

function getServerSnapshot() {
  return false;
}

export default function Navbar() {
  const isLoggedIn = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return (
    <nav className="flex justify-between items-center px-6 py-4 bg-white shadow-md">
      <Link href="/" className="text-xl font-bold text-blue-600">
        🚀 MyApp
      </Link>

      <div className="flex items-center gap-4">
        {isLoggedIn ? (
          <>
            <Link href="/dashboard">📊 Dashboard</Link>
            <Link href="/profile">👤 Profile</Link>
            <LogoutButton />
          </>
        ) : (
          <>
            <Link href="/login">Login</Link>
            <Link href="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
