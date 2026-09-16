'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import EditProfileForm from './EditProfileForm';

function getInitials(email: string) {
  return email ? email.slice(0, 2).toUpperCase() : '??';
}

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  };

  useEffect(() => {
    const token = getToken();

    if (!token) {
      router.replace('/login');
      return;
    }

    let isMounted = true;

    async function fetchUser() {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || '';
        const res = await fetch(`${apiUrl}/api/users/me`, {
          credentials: 'include',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });

        if (res.status === 401 || res.status === 404) {
          // Token expired or invalid session state
          if (isMounted) router.replace('/login');
          return;
        }

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error(`Expected JSON, received ${contentType}`);
        }

        const body = await res.json();
        const user = body.data || body;

        if (isMounted) {
          setEmail(user.email || '');
          setUserId(user.id || null);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load user profile:', err);
        }
      }
    }

    fetchUser();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const initials = getInitials(email);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white border border-gray-200 rounded-xl p-8 w-full max-w-md shadow-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center text-2xl font-medium text-purple-700 mb-3">
            {initials}
          </div>
          <h1 className="text-xl font-semibold text-gray-900">{email}</h1>
        </div>

        <div className="border-t border-gray-100 pt-4 space-y-4">
          <div className="flex justify-between">
            <span className="text-gray-500">Email</span>
            <span className="font-mono text-gray-800">{email}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-500">User ID</span>
            <span className="font-mono text-gray-800">{userId ?? '—'}</span>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-6">
          <EditProfileForm />
        </div>
        {/* ✅ FIXED LOGOUT */}
        <button
          onClick={() => {
            localStorage.removeItem('auth_token');

            document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';

            router.push('/login');
          }}
          className="w-full mt-6 py-2 rounded bg-red-500 text-white"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
