"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import LogoutButton from "./LogoutButton";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
  if (typeof window === "undefined") return false; // SSR guard
  return !!localStorage.getItem("token");
});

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
