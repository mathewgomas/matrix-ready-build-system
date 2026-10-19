'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import LogoutButton from './LogoutButton';

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const hasLocal = typeof window !== 'undefined' && !!localStorage.getItem('auth_token');
      const hasCookie = typeof document !== 'undefined' && document.cookie.includes('auth_token=');
      setIsLoggedIn(hasLocal || hasCookie);
    };

    checkAuth();

    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);
  }, []);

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
