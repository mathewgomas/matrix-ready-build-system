"use client";

import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="flex justify-between items-center px-6 py-4 bg-white shadow-md">
      <Link href="/" className="text-xl font-bold text-blue-600">
        🚀 MyApp
      </Link>

      <div className="flex items-center gap-4">
        <Link href="/dashboard" className="text-gray-700 hover:text-blue-600">
          📊 Dashboard
        </Link>

        <Link href="/profile" className="text-gray-700 hover:text-blue-600">
          👤 Profile
        </Link>

        <button
          onClick={() => {
            localStorage.removeItem("token");
            window.location.href = "/login";
          }}
          className="text-sm text-red-500 hover:text-red-700"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

