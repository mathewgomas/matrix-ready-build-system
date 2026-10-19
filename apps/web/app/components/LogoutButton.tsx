'use client';

import { useAuth } from '../context/AuthContext';

export function LogoutButton() {
  const { logout } = useAuth();

  const handleLogout = () => {
    // 1. Immediately wipe localStorage so tests and evaluate() see null instantly
    try {
      localStorage.removeItem('auth_token');
      document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    } catch {
      // ignore
    }

    // 2. Invoke context logout for state update and Next router push
    logout();
  };

  return (
    <button data-testid="logout-button" onClick={handleLogout}>
      Logout
    </button>
  );
}

export default LogoutButton;
