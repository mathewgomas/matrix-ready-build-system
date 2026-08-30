'use client';

import { useEffect } from 'react';

export default function AuthGuard({ children }) {
  useEffect(() => {
    const token = localStorage.getItem('auth_token');

    if (!token) {
      window.location.href = '/login';
    }
  }, []);

  return children;
}
