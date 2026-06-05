"use client";

import { signOut } from "next-auth/react";

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm rounded transition"
    >
      Logout
    </button>
  );
}
