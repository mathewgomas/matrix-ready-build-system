"use client";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";

function getInitials(email: string) {
  return email ? email.slice(0, 2).toUpperCase() : "??";
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      window.location.href = "/login";
    }
  }, [status]);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/profile`,
          { headers: { Authorization: `Bearer ${(session as any)?.apiToken}` } }
        );
        const data = await res.json();
        setUserId(data.id);
      } catch {}
    }
    if (session) fetchUser();
  }, [session]);

  if (status === "loading") {
    return <p className="p-6 text-gray-500">Loading...</p>;
  }

  const email = session?.user?.email ?? "";
  const initials = getInitials(email);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white border border-gray-200 rounded-xl p-8 w-full max-w-md shadow-sm">

        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center text-2xl font-medium text-purple-700 mb-3">
            {initials}
          </div>
          <h1 className="text-xl font-semibold text-gray-900">{email}</h1>
          <span className="mt-2 inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-green-50 text-green-700">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"></span>
            Active session
          </span>
        </div>

        <div className="border-t border-gray-100 pt-4 space-y-0">
          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <span className="text-sm text-gray-500 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              Email
            </span>
            <span className="text-sm font-mono text-gray-800">{email}</span>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <span className="text-sm text-gray-500 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" /></svg>
              User ID
            </span>
            <span className="text-sm font-mono text-gray-800">{userId ?? "—"}</span>
          </div>

          <div className="flex items-center justify-between py-3">
            <span className="text-sm text-gray-500 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              Session
            </span>
            <span className="text-sm text-green-600 font-medium">Active</span>
          </div>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full mt-6 py-2.5 rounded-lg border border-red-200 bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition flex items-center justify-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          Sign out
        </button>

      </div>
    </div>
  );
}
