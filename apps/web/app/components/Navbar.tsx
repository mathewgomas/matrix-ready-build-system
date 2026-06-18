"use client";

import { useEffect, useState } from "react";
import LogoutButton from "./LogoutButton";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token);
  }, []);

  if (isLoggedIn === null) {
    return (
      <nav className="flex justify-between items-center px-6 py-4 bg-white shadow-md">
        <a href="/" className="text-xl font-bold text-blue-600">
          🚀 MyApp
        </a>
      </nav>
    );
  }

  return (
    <nav className="flex justify-between items-center px-6 py-4 bg-white shadow-md">
      <a href="/" className="text-xl font-bold text-blue-600">
        🚀 MyApp
      </a>
      <div className="flex items-center gap-4">
        {isLoggedIn ? (
          <>
            <a href="/dashboard">📊 Dashboard</a>
            <a href="/profile">👤 Profile</a>
            <LogoutButton />
          </>
        ) : (
          <>
            <a href="/login">Login</a>
            <a href="/register">Register</a>
          </>
        )}
      </div>
    </nav>
  );
}
